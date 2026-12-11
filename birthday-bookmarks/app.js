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
const artworkSelect = document.querySelector("#artwork");
const imageFile = document.querySelector("#image-file");
const imageFit = document.querySelector("#image-fit");
const photoSize = document.querySelector("#photo-size");
const photoSizeLabel = document.querySelector("#photo-size-label");
const dailyEditor = document.querySelector("#daily-editor");
const dailyLine = document.querySelector("#daily-line");
const flowerOriginalActions = document.querySelector("#flower-original-actions");
const flowerOriginal = document.querySelector("#flower-original");
const loadFlowerPhoto = document.querySelector("#load-flower-photo");
const uploadPanel = document.querySelector("#image-upload");
const fitLabel = document.querySelector("#image-fit-label");
const clearImage = document.querySelector("#clear-image");
const imageStatus = document.querySelector("#image-status");
const choiceDetail = document.querySelector("#choice-detail");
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
const modeLabels = {
  lit: "문학 문장", authors: "작가의 문장", geo: "지리 이야기",
  hubble: "허블 우주사진", flower: "탄생화", daily: "오늘의 한 문장"
};
const modeHeadings = {
  lit: "문장 고르기", authors: "문장 고르기", geo: "지리 탐험 고르기",
  hubble: "생일의 우주 관측 기록", flower: "생일의 꽃과 꽃말", daily: "한 문장 고르기"
};
const defaultArt = {
  lit: "quote", authors: "quote", geo: "world", hubble: "hubble", flower: "flower", daily: "bloom"
};
const defaultColors = {
  lit: "plum", authors: "navy", geo: "pine", hubble: "navy", flower: "plum", daily: "cream"
};
const artworkPreferences = {};
const photoSizes = {
  small: { width: 620, pocket: 176, bookmark: 344 },
  medium: { width: 634, pocket: 218, bookmark: 406 },
  large: { width: 644, pocket: 262, bookmark: 470 }
};
const hubbleBase = "https://science.nasa.gov/specials/apps/what-did-hubble-see-on-your-birthday/";
const nasaScience = "https://science.nasa.gov/";
const flowerSource = "https://blog.naver.com/lilylove0310/";
let uploadedPhoto = null;
let uploadRequest = 0;
let fileFeedback = "";
let remotePhoto = { url: "", picture: null, pending: false, failed: false };
let mode = "lit";
let event = null;
let selection = 0;
let cards = [];
let exporting = false;
let urlReady = false;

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
  if (mode === "hubble") {
    const [name, year, file, source, credit] = hubbleDays[key];
    const hash = "#" + file.match(/^[a-z]+-\d+/)[0] + "-1";
    return [{
      title: year + "년 " + month + "월 " + day + "일 관측",
      line: name,
      kind: "NASA 허블 관측 · 생일과 같은 월·일",
      detail: "관측한 해는 생년과 다를 수 있어요." + (credit ? " 사진 크레딧 · " + credit : ""),
      sources: [["NASA 생일 기록", hubbleBase + hash], ["원본 자료와 크레딧", nasaScience + source]],
      credit: credit || "NASA 허블 · 원본에서 크레딧 확인",
      image: hubbleBase + "images/" + encodeURIComponent(file)
    }];
  }
  if (mode === "flower") {
    const flowers = birthdayFlowers[key];
    if (!flowers) {
      return [{
        title: "아직 확인하지 못한 탄생화",
        line: "오늘도 너만의 속도로 피어나길.",
        kind: "교실 창작 문장",
        detail: "기준 자료에서 이 날짜의 탄생화와 꽃말을 확인하지 못했어요.",
        sources: [["기준 자료", flowerSource]]
      }];
    }
    return flowers.map(([name, english, meaning, post, verification]) => {
      const photo = flowerPhotos[name];
      const sources = [["탄생화 원문", flowerSource + post]];
      let detail = "꽃말은 기준 자료의 관습적 표현이에요.";
      if (verification === "부분확인") detail += " 원문에 영문명이 없어요.";
      if (photo) {
        sources.push(["꽃 사진 원본·크레딧", photo[1]], [photo[3], photo[4]]);
        detail += " 사진 · " + photo[5] + " / " + photo[2];
      } else {
        detail += " 재사용이 확인된 꽃 사진은 아직 없어요. 원문을 보거나 내 사진을 넣을 수 있어요.";
      }
      return {
        title: name + (english ? " · " + english : ""),
        line: "꽃말 · " + meaning,
        kind: "어썸의 탄생화 기준",
        detail,
        sources,
        originalPhotoPage: flowerSource + post,
        image: photo?.[0],
        credit: photo ? photo[2] + " · " + photo[3] + " · Wikimedia Commons" : null
      };
    });
  }
  if (mode === "daily") {
    const first = (month * 31 + day) % dailyLines.length;
    const suggestions = [0, 7, 13].map(offset => ({
      title: "담임이 건네는 오늘의 한 문장",
      line: dailyLines[(first + offset) % dailyLines.length],
      kind: "교실 창작 문장"
    }));
    return [...suggestions, {
      title: "담임이 직접 쓴 문장",
      line: dailyLine.value.trim(),
      kind: "직접 입력",
      custom: true
    }];
  }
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

  const picks = [month - 1, (month + 2 + day % 5) % geographyDiscoveries.length, (month + 7) % geographyDiscoveries.length];
  const discoveries = [...new Set(picks)].map(index => {
    const [title, place, line, question, agency, url] = geographyDiscoveries[index];
    return { title, line, context: place, question, kind: place, sources: [[agency, url]] };
  });
  const event = geographyDates[key];
  if (event) {
    const [title, line, question] = event;
    discoveries.unshift({ title, line, question, kind: "이날의 국제기념일", sources: [["유엔 기념일 목록", unitedNations]] });
  }
  return discoveries;

}

function updateSelection() {
  const card = cards[selection];
  options.querySelectorAll("button.choice").forEach((button, index) => {
    button.setAttribute("aria-pressed", String(selection === index));
  });
  dailyEditor.hidden = mode !== "daily" || !card;
  flowerOriginalActions.hidden = !card?.originalPhotoPage;
  if (card?.originalPhotoPage) flowerOriginal.href = card.originalPhotoPage;
  sourcePanel.replaceChildren();
  if (card?.sources) {
    sourcePanel.append("출처 · ");
    card.sources.forEach(([label, url], index) => {
      if (index) sourcePanel.append(" · ");
      sourcePanel.append(externalLink(label, url));
    });
  }
  if (artworkKind() === "world") {
    if (card?.sources) sourcePanel.append(" · ");
    sourcePanel.append(externalLink("지도: Natural Earth · Equal Earth", "https://www.naturalearthdata.com/about/terms-of-use/"));
  }
  const detail = card?.question ? "탐구 질문 · " + card.question : card?.detail;
  choiceDetail.textContent = detail || "";
  choiceDetail.hidden = !detail;
  syncArtwork();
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
  heading.textContent = modeHeadings[mode];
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
    label.textContent = card.custom ? "내 문장으로 책갈피 만들기" : mode === "daily" ? card.line : card.kind;
    button.append(title);
    // 책갈피에 실제로 들어갈 문장을 선택지에서 바로 읽을 수 있게 한다
    if (!card.custom && mode !== "daily" && card.line && card.line !== card.title) {
      const line = document.createElement("span");
      line.className = "choice-line";
      line.textContent = card.line;
      button.append(line);
    }
    button.append(label);
    button.addEventListener("click", () => {
      selection = index;
      status.textContent = "";
      updateSelection();
      if (card.custom) dailyLine.focus();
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

function fittedText(text, x, top, maximum, width, maxHeight, color, family = sans, weight = 500, min = 19) {
  if (!text) return;
  let size = maximum;
  let lines;
  do {
    ctx.font = weight + " " + size + "px " + family;
    lines = linesFor(text, width);
    if (lines.length * size * 1.27 <= maxHeight) break;
    size -= 1;
  } while (size >= min);
  size = Math.max(min, size);
  const capacity = Math.max(1, Math.floor(maxHeight / (size * 1.27)));
  if (lines.length > capacity) {
    lines = lines.slice(0, capacity);
    let last = lines.at(-1);
    while (last && ctx.measureText(last + "…").width > width) last = last.slice(0, -1);
    lines[capacity - 1] = last + "…";
  }
  ctx.fillStyle = color;
  ctx.font = weight + " " + size + "px " + family;
  for (const [index, line] of lines.entries()) ctx.fillText(line, x, top + size + index * size * 1.27);
}

function artworkKind() {
  return artworkSelect.value === "auto" ? defaultArt[mode] : artworkSelect.value;
}

function syncArtwork() {
  const kind = artworkKind();
  uploadPanel.hidden = kind !== "own";
  const url = kind === "hubble" || kind === "flower" ? cards[selection]?.image : null;
  fitLabel.hidden = kind === "own" ? !uploadedPhoto : !url;
  photoSizeLabel.hidden = fitLabel.hidden || imageFit.value === "background";
  clearImage.hidden = !uploadedPhoto;
  if (url && remotePhoto.url !== url) {
    const state = { url, picture: null, pending: true, failed: false };
    remotePhoto = state;
    const picture = new Image();
    picture.crossOrigin = "anonymous";
    picture.referrerPolicy = "no-referrer";
    picture.onload = () => {
      state.picture = picture;
      state.pending = false;
      if (remotePhoto === state) render();
    };
    picture.onerror = () => {
      state.failed = true;
      state.pending = false;
      if (remotePhoto === state) render();
    };
    picture.src = url;
  }
  render();
}

function acceptPhoto() {
  const request = ++uploadRequest;
  const file = imageFile.files[0];
  if (!file) return;
  const validType = /^image\/(png|jpeg|webp|gif|avif)$/.test(file.type);
  if (!validType || file.size > 15 * 1024 * 1024) {
    fileFeedback = "15 MB 이하의 PNG, JPG, WebP, GIF, AVIF 사진을 골라 주세요.";
    imageFile.value = "";
    render();
    return;
  }
  const temporary = URL.createObjectURL(file);
  const photo = new Image();
  photo.onload = () => {
    URL.revokeObjectURL(temporary);
    if (request !== uploadRequest) return;
    uploadedPhoto = photo;
    fileFeedback = "사진을 미리보기와 저장 파일에 넣었어요.";
    syncArtwork();
  };
  photo.onerror = () => {
    URL.revokeObjectURL(temporary);
    if (request !== uploadRequest) return;
    fileFeedback = "이 사진을 열 수 없어요. 다른 이미지 파일을 골라 주세요.";
    imageFile.value = "";
    render();
  };
  photo.src = temporary;
}

function render() {
  const card = cards[selection];
  const format = formats[sizeSelect.value];
  const pocket = sizeSelect.value === "pocket";
  const [paper, originalInk, originalAccent] = palettes[themeSelect.value === "auto"
    ? defaultColors[mode]
    : themeSelect.value];
  const date = card ? monthSelect.value + "월 " + daySelect.value + "일" : "월 · 일";
  const label = modeLabels[mode];
  const encouragement = encouragementSelect.value === "custom"
    ? noteInput.value.trim() : encouragements[encouragementSelect.value] || "";
  const signature = signatureInput.value.trim();
  const showEvent = Boolean(card && event && includeEvent.checked);
  const eventLine = showEvent ? event[0] + "년 · " + event[1] : "";
  const height = format.height;
  const kind = artworkKind();
  const matchesRemote = (kind === "hubble" || kind === "flower") && card?.image === remotePhoto.url;
  const photo = kind === "own" ? uploadedPhoto : (matchesRemote ? remotePhoto.picture : null);
  const imageLoading = matchesRemote && remotePhoto.pending;
  const imageFailed = matchesRemote && remotePhoto.failed;
  const photoCredit = matchesRemote && photo ? card.credit : "";
  const dimensions = photoSizes[photoSize.value];
  const photoTop = pocket ? 217 : 263;
  const photoHeight = pocket ? dimensions.pocket : dimensions.bookmark;
  const photoBottom = photoTop + photoHeight;
  const canExport = Boolean(card && (!card.custom || card.line));
  const fullBackground = photo && imageFit.value === "background";
  const ink = fullBackground ? "#fffdf5" : originalInk;
  const accent = fullBackground ? "#ffe6bc" : originalAccent;
  const imageOrigin = kind === "hubble" ? "NASA" : "Wikimedia Commons";
  imageStatus.textContent = kind === "own" ? fileFeedback || "사진을 선택하면 책갈피에 들어가요."
    : imageLoading ? imageOrigin + "에서 사진을 불러오는 중이에요."
    : imageFailed ? "사진을 불러오지 못했어요. 원본 링크에서 열거나 다른 삽화를 선택해 주세요."
    : matchesRemote && photo ? imageOrigin + "의 실제 사진이 들어갔어요."
    : kind === "bloom" || kind === "flower" ? "꽃 모티프 삽화예요."
    : "";
  download.disabled = !canExport || exporting || imageLoading;
  document.querySelector("#share").disabled = download.disabled;
  if (imageLoading || !canExport) printButton.dataset.loading = "true";
  else delete printButton.dataset.loading;
  const queueLength = document.querySelector("#print-queue").childElementCount;
  printButton.disabled = queueLength === 0 && (!canExport || imageLoading);
  document.querySelector("#add-to-print").disabled = !canExport || imageLoading || queueLength >= 36;
  [canvas.width, canvas.height] = format.pixels;
  canvas.style.setProperty("--print-width", format.mm[0] + "mm");
  canvas.style.setProperty("--print-height", format.mm[1] + "mm");
  canvas.style.setProperty("--preview-width", (mode === "geo" ? format.previewWidth + 28 : format.previewWidth) + "px");
  spec.textContent = format.mm.join(" × ") + " mm · " + format.pixels.join(" × ") + " px";
  canvas.setAttribute("aria-label", card
    ? [date, label, card.title, card.line, eventLine, encouragement, signature].filter(Boolean).join(" · ")
    : label + " 책갈피. 생일을 선택하면 완성된 책갈피를 볼 수 있어요.");

  ctx.setTransform(canvas.width / 720, 0, 0, canvas.height / height, 0, 0);
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, 720, height);
  if (fullBackground) paintImageBackground(ctx, photo, height);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(29, 29, 662, height - 58);
  ctx.strokeRect(41, 41, 638, height - 82);
  ctx.textAlign = "center";
  textLine(card ? "생일 축하해" : label, 360, pocket ? 112 : 135, 33, accent, sans, 700);
  textLine(date, 360, pocket ? 200 : 245, pocket ? 70 : 81, ink, serif, 750);
  if (photo && !fullBackground) {
    paintPhoto(ctx, photo, { left: (720 - dimensions.width) / 2, top: photoTop, width: dimensions.width, height: photoHeight, crop: imageFit.value === "cover" });
  } else if (!photo) {
    const illustration = kind === "hubble" ? "stars" : kind === "flower" ? "bloom" : kind;
    const scale = kind === "world" ? (pocket ? .86 : 1.05) : (pocket ? .36 : .7);
    paintArtwork(ctx, illustration, accent, pocket ? 293 : 427, scale);
  }
  const captionTop = photo && !fullBackground ? photoBottom + (pocket ? 9 : 16)
    : (pocket ? (kind === "world" ? 405 : 361) : 620);
  const captionBottom = mode === "hubble" ? (pocket ? 594 : 960) : (pocket ? 611 : 987);
  const captionRoom = Math.max(100, captionBottom - captionTop);
  if (card) {
    const isHubble = mode === "hubble";
    const inlineCredit = isHubble ? "" : photoCredit || card.context;
    const hasCredit = Boolean(inlineCredit);
    const textRoom = Math.floor(captionRoom * (hasCredit ? .57 : .69));
    const titleRoom = Math.floor(captionRoom * (hasCredit ? .22 : .29));
    const creditRoom = captionRoom - textRoom - titleRoom;
    const mainLine = card.custom && !card.line ? "담임의 한 문장을 적어 주세요." : card.line;
    const titleLine = isHubble ? card.title + " · 허블 우주망원경" : card.title;
    fittedText(mainLine, 360, captionTop, pocket ? (isHubble ? 35 : 48) : (isHubble ? 48 : 58), 570,
      textRoom, ink, isHubble ? sans : serif, 680, isHubble ? 13 : 17);
    fittedText(titleLine, 360, captionTop + textRoom, pocket ? 24 : 33, 558,
      titleRoom, accent, sans, 700, 13);
    if (hasCredit) {
      fittedText(inlineCredit, 360, captionTop + textRoom + titleRoom, pocket ? 15 : 21, 559,
        creditRoom, accent, sans, 550, 9);
    }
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
    if (isHubble && photoCredit) {
      fittedText(photoCredit, 360, pocket ? 1034 : 1648, pocket ? 14 : 19, 555, pocket ? 35 : 44, accent, sans, 550, 9);
    }
  } else {
    fittedText("생일을 선택해 주세요.", 360, captionTop, pocket ? 43 : 53, 550, 115, ink, serif, 680);
  }
  textLine(kind === "world" ? "EQUAL EARTH · NATURAL EARTH" : "HAPPY GEO", 360, height - (pocket ? 72 : 93), pocket ? 22 : 27, accent, sans, 750);
  syncUrl();
  updateToPreview();
}

// 주소에는 종류·날짜·선택·규격·색상·삽화만 담는다. 직접 쓴 문구, 보내는 사람, 사진은 넣지 않는다.
function syncUrl() {
  if (!urlReady) return;
  const params = new URLSearchParams();
  params.set("m", mode);
  if (monthSelect.value && daySelect.value) {
    params.set("d", monthSelect.value.padStart(2, "0") + daySelect.value.padStart(2, "0"));
    if (selection && !cards[selection]?.custom) params.set("c", String(selection));
  }
  if (sizeSelect.value !== "bookmark") params.set("size", sizeSelect.value);
  if (themeSelect.value !== "auto") params.set("color", themeSelect.value);
  if (artworkSelect.value !== "auto" && artworkSelect.value !== "own") params.set("art", artworkSelect.value);
  const next = "?" + params.toString();
  if (next !== location.search) {
    try { history.replaceState(null, "", next + location.hash); } catch (error) { /* 파일로 열었을 때 등 */ }
  }
}

function selectHasValue(select, value) {
  return [...select.options].some(option => option.value === value);
}

function readUrl() {
  const params = new URLSearchParams(location.search);
  const nextMode = params.get("m");
  if (nextMode && modeLabels[nextMode]) {
    mode = nextMode;
    document.body.dataset.mode = mode;
    modeButtons.forEach(option => option.setAttribute("aria-pressed", String(option.dataset.mode === mode)));
  }
  const date = params.get("d");
  if (date && /^\d{4}$/.test(date)) {
    const month = Number(date.slice(0, 2));
    const day = Number(date.slice(2));
    if (month >= 1 && month <= 12 && day >= 1 && day <= daysByMonth[month - 1]) {
      monthSelect.value = String(month);
      populate(daySelect, daysByMonth[month - 1], "일", day);
      daySelect.disabled = false;
    }
  }
  const size = params.get("size");
  if (size && formats[size]) sizeSelect.value = size;
  const color = params.get("color");
  if (color && selectHasValue(themeSelect, color)) themeSelect.value = color;
  const art = params.get("art");
  if (art && art !== "own" && selectHasValue(artworkSelect, art)) artworkSelect.value = art;
  return Number.parseInt(params.get("c"), 10);
}

// 휴대폰: 미리보기가 화면 밖에 있으면 아래쪽에 이동 단추를 띄운다
const toPreview = document.querySelector("#to-preview");
const previewPanel = document.querySelector(".preview");
let previewVisible = false;
function updateToPreview() {
  toPreview.hidden = previewVisible || !cards.length;
}
if ("IntersectionObserver" in window) {
  new IntersectionObserver(entries => {
    previewVisible = entries.some(entry => entry.isIntersecting);
    updateToPreview();
  }, { threshold: 0.15 }).observe(canvas);
}
toPreview.addEventListener("click", () => {
  previewPanel.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
});

monthSelect.addEventListener("change", () => {
  const month = Number(monthSelect.value);
  const priorDay = Number(daySelect.value);
  populate(daySelect, daysByMonth[month - 1] || 0, "일", priorDay);
  daySelect.disabled = !month;
  updateCards();
});
daySelect.addEventListener("change", updateCards);
themeSelect.addEventListener("change", render);
artworkSelect.addEventListener("change", updateSelection);
imageFit.addEventListener("change", syncArtwork);
photoSize.addEventListener("change", render);
dailyLine.addEventListener("input", () => {
  const custom = cards.findIndex(card => card.custom);
  if (custom < 0) return;
  selection = custom;
  cards[custom].line = dailyLine.value.trim();
  updateSelection();
});
loadFlowerPhoto.addEventListener("click", () => {
  artworkSelect.value = "own";
  updateSelection();
  imageFile.click();
});
imageFile.addEventListener("change", acceptPhoto);
clearImage.addEventListener("click", () => {
  uploadRequest += 1;
  uploadedPhoto = null;
  fileFeedback = "";
  imageFile.value = "";
  syncArtwork();
  imageFile.focus();
});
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
  artworkPreferences[mode] = artworkSelect.value;
  mode = button.dataset.mode;
  artworkSelect.value = mode === "geo" ? "auto" : artworkPreferences[mode] || "auto";
  document.body.dataset.mode = mode;
  modeButtons.forEach(option => option.setAttribute("aria-pressed", String(option === button)));
  updateCards();
}));

function exportName() {
  return "HappyGEO-" + mode + "-" + monthSelect.value.padStart(2, "0") + "-" +
    daySelect.value.padStart(2, "0") + "-" + formats[sizeSelect.value].mm.join("x") + ".png";
}

// 휴대폰 공유 시트(사진 앱 저장·메신저)로 보내기. 파일 공유를 지원하는 브라우저에서만 보인다.
const shareButton = document.querySelector("#share");
function canShareFiles() {
  try {
    return Boolean(navigator.share && navigator.canShare &&
      navigator.canShare({ files: [new File([""], "test.png", { type: "image/png" })] }));
  } catch (error) {
    return false;
  }
}
if (canShareFiles()) {
  shareButton.hidden = false;
  shareButton.addEventListener("click", () => {
    if (download.disabled) return;
    canvas.toBlob(async blob => {
      if (!blob) {
        status.textContent = "이미지를 만들지 못했어요. 다시 시도해 주세요.";
        return;
      }
      try {
        await navigator.share({ files: [new File([blob], exportName(), { type: "image/png" })], title: "생일 책갈피" });
        status.textContent = "보내기를 마쳤어요.";
      } catch (error) {
        if (error?.name !== "AbortError") status.textContent = "보내기가 안 되면 ‘PNG 저장’을 눌러 주세요.";
      }
    }, "image/png");
  });
}

download.addEventListener("click", () => {
  if (download.disabled) return;
  const filename = exportName();
  exporting = true;
  download.disabled = true;
  status.textContent = "";
  canvas.toBlob(blob => {
    exporting = false;
    render();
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

const initialChoice = readUrl();
updateCards();
if (Number.isInteger(initialChoice) && initialChoice > 0 && initialChoice < cards.length && !cards[initialChoice].custom) {
  const hidden = options.querySelector("[data-extra-author][hidden]");
  if (hidden && options.querySelectorAll("button.choice")[initialChoice]?.hidden) {
    options.querySelectorAll("[data-extra-author]").forEach(button => { button.hidden = false; });
    [...options.querySelectorAll("button.action")].forEach(button => button.remove());
  }
  selection = initialChoice;
  updateSelection();
}
urlReady = true;
syncUrl();
