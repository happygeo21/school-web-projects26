const monthSelect = document.querySelector("#month");
const daySelect = document.querySelector("#day");
const themeSelect = document.querySelector("#theme");
const noteInput = document.querySelector("#note");
const sizeSelect = document.querySelector("#size");
const spec = document.querySelector("#spec");
const encouragementSelect = document.querySelector("#encouragement");
const customLabel = document.querySelector("#custom-label");
const signatureInput = document.querySelector("#signature");
const historyPanel = document.querySelector("#history");
const eventText = document.querySelector("#event-text");
const eventSource = document.querySelector("#event-source");
const eventOption = document.querySelector("#event-option");
const includeEvent = document.querySelector("#include-event");
const options = document.querySelector("#options");
const sourcePanel = document.querySelector("#source");
const heading = document.querySelector("#choices-title");
const modeButtons = [...document.querySelectorAll("[data-mode][aria-pressed]")];
const download = document.querySelector("#download");
const printButton = document.querySelector("#print");
const status = document.querySelector("#status");
const canvas = document.querySelector("#card");
const ctx = canvas.getContext("2d");

const daysByMonth = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const palettes = {
  plum: ["#482235", "#ffecde", "#eeaab5"],
  pine: ["#153f39", "#f1f4d9", "#a9d7b6"],
  navy: ["#202e4d", "#f6edda", "#b9caed"],
  cream: ["#f3e0be", "#392a27", "#875041"]
};

const formats = {
  bookmark: { mm: [50, 125], pixels: [720, 1800], height: 1800, previewWidth: 178 },
  pocket: { mm: [54, 86], pixels: [756, 1204], height: 1147, previewWidth: 228 }
};
const modeLabels = { lit: "문학 문장", authors: "작가의 문장", geo: "지리 이야기" };
let mode = "lit";
let event = null;
let selection = 0;
let cards = [];
let exporting = false;

function populate(select, count, suffix, prior) {
  select.replaceChildren(new Option(suffix + " 선택", ""));
  for (let value = 1; value <= count; value += 1) {
    select.add(new Option(value + suffix, value));
  }
  select.value = prior && prior <= count ? prior : "";
}

populate(monthSelect, 12, "월");
populate(daySelect, 0, "일");
daySelect.disabled = true;

function dailyCards(month, day) {
  const key = month + "-" + day;
  if (mode === "authors") {
    const offset = (month * 31 + day) % authorCards.length;
    const recommendations = Array.from({ length: 3 }, (_, i) => authorCards[(offset + i) % authorCards.length]);
    const choices = [literatureDates[key], ...recommendations].filter(Boolean);
    if (choices.length < authorCards.length) {
      choices.push(...authorCards.filter(card => !choices.includes(card)));
    }
    return choices;
  }
  if (mode === "lit") {
    const monthChoices = literaryMonths[month - 1].map(([title, line]) => ({
      title, line, kind: "계절에서 고른 창작 문장"
    }));
    if (day % 2 === 0) monthChoices.reverse();
    return [literatureDates[key], ...monthChoices].filter(Boolean);
  }

  const monthChoices = geoMonths[month - 1].map(([title, line]) => ({
    title, line, kind: "이달의 지리 탐구 질문"
  }));
  if (day % 2 === 0) monthChoices.reverse();
  const event = geographyDates[key];
  if (!event) return monthChoices;

  const [title, line, question] = event;
  return [{
    title, line, question,
    kind: "이날의 기념일",
    sources: [["유엔 기념일 목록", unitedNations]]
  }, ...monthChoices];
}

function updateSelection() {
  const card = cards[selection];
  options.querySelectorAll("button").forEach((button, index) => {
    button.setAttribute("aria-pressed", String(selection === index));
  });
  sourcePanel.replaceChildren();
  if (card?.sources) {
    sourcePanel.append("출처 · ");
    card.sources.forEach(([label, url], index) => {
      if (index) sourcePanel.append(" · ");
      sourcePanel.append(externalLink(label, url));
    });
  }
  download.disabled = !card || exporting;
  printButton.disabled = !card;
  render();
}

function externalLink(label, url) {
  const link = document.createElement("a");
  link.textContent = label;
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  return link;
}

function updateHistory(month, day) {
  historyPanel.hidden = !month || !day;
  event = historicalEvents[month + "-" + day] || null;
  eventSource.replaceChildren();
  eventOption.hidden = !event;
  eventText.textContent = event ? event[0] + "년 · " + event[1] : "이 날짜에 수록된 역사 사건은 준비 중이에요.";
  if (!event) return;
  eventSource.append("출처 · ", externalLink(event[3], event[2]));
  if (event[3].includes("위키백과")) {
    eventSource.append(" · 발췌·편집 · ", externalLink("CC BY-SA 4.0", "https://creativecommons.org/licenses/by-sa/4.0/deed.ko"));
  }
}

function updateCards() {
  const month = Number(monthSelect.value);
  const day = Number(daySelect.value);
  selection = 0;
  status.textContent = "";
  options.replaceChildren();
  heading.textContent = mode === "geo" ? "이야기 고르기" : "문장 고르기";
  updateHistory(month, day);
  cards = month && day ? dailyCards(month, day) : [];
  if (!cards.length) {
    const hint = document.createElement("p");
    hint.className = "hint";
    hint.textContent = "월과 일을 고르면 선택할 수 있어요.";
    options.append(hint);
  }
  const initialCount = mode === "authors" ? (literatureDates[month + "-" + day] ? 4 : 3) : cards.length;
  cards.forEach((card, index) => {
    const button = document.createElement("button");
    const title = document.createElement("strong");
    const label = document.createElement("span");
    button.type = "button";
    button.className = "choice";
    title.textContent = card.title;
    label.textContent = card.kind;
    button.append(title, label);
    button.addEventListener("click", () => {
      selection = index;
      status.textContent = "";
      updateSelection();
    });
    if (index >= initialCount) {
      button.hidden = true;
      button.setAttribute("data-extra-author", "");
    }
    options.append(button);
  });
  if (cards.length > initialCount) {
    const more = document.createElement("button");
    more.type = "button";
    more.className = "action";
    more.textContent = "다른 작가 문장 더 보기";
    more.addEventListener("click", () => {
      const extras = [...options.querySelectorAll("[data-extra-author]")];
      extras.forEach(button => { button.hidden = false; });
      more.remove();
      extras[0]?.focus();
    });
    options.append(more);
  }
  updateSelection();
}

const serif = 'Georgia, "Batang", "AppleMyungjo", serif';
const sans = 'system-ui, "Malgun Gothic", sans-serif';

function textLine(text, x, y, size, color, family = sans, weight = 500) {
  ctx.fillStyle = color;
  ctx.font = weight + " " + size + "px " + family;
  ctx.fillText(text, x, y);
}

function linesFor(text, maxWidth) {
  const lines = [];
  for (const paragraph of text.split(" / ")) {
    let row = "";
    for (const word of paragraph.split(/\s+/)) {
      if (row && ctx.measureText(row + " " + word).width > maxWidth) {
        lines.push(row);
        row = "";
      }
      const addition = (row ? " " : "") + word;
      for (const character of addition) {
        if (row && ctx.measureText(row + character).width > maxWidth) {
          lines.push(row);
          row = "";
        }
        row += character;
      }
    }
    if (row) lines.push(row);
  }
  return lines;
}

function fittedText(text, x, top, maximum, width, maxHeight, color, family = sans, weight = 500) {
  if (!text) return;
  let size = maximum;
  let lines;
  do {
    ctx.font = weight + " " + size + "px " + family;
    lines = linesFor(text, width);
    if (lines.length * size * 1.27 <= maxHeight) break;
    size -= 1;
  } while (size >= 19);
  ctx.fillStyle = color;
  ctx.font = weight + " " + size + "px " + family;
  for (const [index, line] of lines.entries()) ctx.fillText(line, x, top + size + index * size * 1.27);
}

function ornament(accent, y, scale) {
  ctx.save();
  ctx.translate(360, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = accent;
  ctx.fillStyle = accent;
  ctx.lineWidth = 3;
  if (mode === "geo") {
    ctx.globalAlpha = .78;
    for (let contour = 1; contour <= 8; contour += 1) {
      ctx.beginPath();
      for (let step = 0; step <= 120; step += 1) {
        const angle = step / 120 * Math.PI * 2;
        const radius = 20 + contour * 22 + 11 * Math.sin(angle * 3 + contour * .3);
        const x = Math.cos(angle) * radius * 1.28;
        const y = Math.sin(angle) * radius * .7 + Math.cos(angle * 2) * 22;
        if (step === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
    }
  } else {
    ctx.globalAlpha = .85;
    ctx.beginPath();
    ctx.arc(0, 0, 112, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = "bold 250px Georgia";
    ctx.textAlign = "center";
    ctx.fillText("“", 0, 106);
    for (const x of [-170, 170]) {
      ctx.beginPath();
      ctx.arc(x, 0, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function render() {
  const card = cards[selection];
  const format = formats[sizeSelect.value];
  const pocket = sizeSelect.value === "pocket";
  const [paper, ink, accent] = palettes[themeSelect.value === "auto"
    ? { lit: "plum", authors: "navy", geo: "pine" }[mode]
    : themeSelect.value];
  const date = card ? monthSelect.value + "월 " + daySelect.value + "일" : "월 · 일";
  const label = modeLabels[mode];
  const encouragement = encouragementSelect.value === "custom"
    ? noteInput.value.trim() : encouragements[encouragementSelect.value] || "";
  const signature = signatureInput.value.trim();
  const showEvent = Boolean(card && event && includeEvent.checked);
  const eventLine = showEvent ? event[0] + "년 · " + event[1] : "";
  const height = format.height;
  [canvas.width, canvas.height] = format.pixels;
  canvas.style.setProperty("--print-width", format.mm[0] + "mm");
  canvas.style.setProperty("--print-height", format.mm[1] + "mm");
  canvas.style.setProperty("--preview-width", format.previewWidth + "px");
  spec.textContent = format.mm.join(" × ") + " mm · " + format.pixels.join(" × ") + " px";
  canvas.setAttribute("aria-label", card
    ? [date, label, card.title, card.line, eventLine, encouragement, signature].filter(Boolean).join(". ")
    : label + " 책갈피. 생일을 선택하면 완성된 책갈피를 볼 수 있어요.");

  ctx.setTransform(canvas.width / 720, 0, 0, canvas.height / height, 0, 0);
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, 720, height);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(29, 29, 662, height - 58);
  ctx.strokeRect(41, 41, 638, height - 82);
  ctx.textAlign = "center";
  textLine(card ? "생일 축하해" : label, 360, pocket ? 112 : 135, 33, accent, sans, 700);
  textLine(date, 360, pocket ? 200 : 245, pocket ? 70 : 81, ink, serif, 750);
  ornament(accent, pocket ? 288 : 423, pocket ? .36 : .7);
  fittedText(card?.line || "생일을 선택해 주세요.", 360, pocket ? 361 : 620, pocket ? 48 : 58, 556, pocket ? 149 : 249, ink, serif, 680);
  if (card) {
    fittedText(card.title, 360, pocket ? 526 : 879, pocket ? 29 : 35, 548, pocket ? 56 : 87, accent, sans, 700);
    if (!showEvent && card.question) {
      fittedText(card.question, 360, pocket ? 616 : 1001, pocket ? 31 : 36, 530, pocket ? 110 : 165, ink);
    }
    if (showEvent) {
      textLine("이날 있었던 일", 360, pocket ? 622 : 1006, pocket ? 25 : 30, accent, sans, 650);
      fittedText(eventLine, 360, pocket ? 633 : 1028, pocket ? 32 : 42, 541, pocket ? 151 : 191, ink);
      textLine(event[3] + (event[3].includes("위키백과") ? " · CC BY-SA 4.0" : ""), 360, pocket ? 807 : 1254, pocket ? 18 : 22, accent);
    }
    const divider = pocket ? 838 : 1310;
    ctx.beginPath();
    ctx.moveTo(114, divider);
    ctx.lineTo(606, divider);
    ctx.stroke();
    fittedText(encouragement, 360, pocket ? 854 : 1350, pocket ? 36 : 48, 540, pocket ? 116 : 206, ink, sans, 650);
    if (signature) textLine(signature, 360, pocket ? 1016 : 1611, pocket ? 25 : 31, accent, sans, 650);
  }
  textLine("HAPPY GEO", 360, height - (pocket ? 72 : 93), pocket ? 22 : 27, accent, sans, 750);
}

monthSelect.addEventListener("change", () => {
  const month = Number(monthSelect.value);
  const priorDay = Number(daySelect.value);
  populate(daySelect, daysByMonth[month - 1] || 0, "일", priorDay);
  daySelect.disabled = !month;
  updateCards();
});
daySelect.addEventListener("change", updateCards);
themeSelect.addEventListener("change", render);
sizeSelect.addEventListener("change", render);
includeEvent.addEventListener("change", render);
encouragementSelect.addEventListener("change", () => {
  customLabel.hidden = encouragementSelect.value !== "custom";
  if (!customLabel.hidden) noteInput.focus();
  render();
});
noteInput.addEventListener("input", render);
signatureInput.addEventListener("input", render);

modeButtons.forEach(button => button.addEventListener("click", () => {
  if (mode === button.dataset.mode) return;
  mode = button.dataset.mode;
  document.body.dataset.mode = mode;
  modeButtons.forEach(option => option.setAttribute("aria-pressed", String(option === button)));
  updateCards();
}));

download.addEventListener("click", () => {
  if (!cards.length || exporting) return;
  const filename = "HappyGEO-" + mode + "-" + monthSelect.value.padStart(2, "0") + "-" +
    daySelect.value.padStart(2, "0") + "-" + formats[sizeSelect.value].mm.join("x") + ".png";
  exporting = true;
  download.disabled = true;
  status.textContent = "";
  canvas.toBlob(blob => {
    exporting = false;
    download.disabled = !cards.length;
    if (!blob) {
      status.textContent = "이미지를 만들지 못했어요. 다시 시도해 주세요.";
      return;
    }
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    status.textContent = "PNG 다운로드를 시작했어요.";
  }, "image/png");
});

printButton.addEventListener("click", () => {
  if (cards.length) window.print();
});
updateCards();
