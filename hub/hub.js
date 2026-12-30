/* 허브 첫 화면. 자료 내용은 links.js에서만 고칩니다. */
(() => {
  const data = window.HAPPYGEO;
  // 상단 분류 탭 순서: 전체 | 트렌드 | AI | 교과 | 담임 | 업무 | 보관
  const TABS = [
    { 탭: "전체", id: "all", css: "" },
    { 탭: "트렌드", id: "trend", css: "trend" },
    { 탭: "AI", id: "ai", css: "ai" },
    { 탭: "교과", id: "subject", css: "subject" },
    { 탭: "담임", id: "homeroom", css: "homeroom" },
    { 탭: "업무", id: "work", css: "work" },
    { 탭: "보관", id: "archive", css: "archive" }
  ];
  // 자료를 옮겨 다니는 다섯 탭(전체·보관은 뺀다). 편집 모드의 묶음·옮기기 목록에도 이 다섯 탭만 쓴다.
  const REGULAR_TABS = TABS.filter(t => t.id !== "all" && t.id !== "archive");
  const TIMELINE = { 탭: "제작 연대기", id: "timeline", css: "made" };
  // 교과 탭 안의 다섯 가지 세부분류. 이름은 links.js의 교과 카드 묶음(묶음)과 글자까지 같아야 한다.
  const SUBJECT_TAB = "교과";
  const SUBJECT_SUBS = [
    { id: "fun", 이름: "재미", 그림: "🎮" },
    { id: "wcgeo", 이름: "세계시민과 지리", 그림: "🌏" },
    { id: "hjgeo", 이름: "한국지리탐구(도시의 미래 탐구)", 그림: "🏙️" },
    { id: "isoc", 이름: "통합사회", 그림: "⚖️" },
    { id: "geo", 이름: "지리 관련", 그림: "🧭" }
  ];
  const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];
  const $ = id => document.getElementById(id);
  const list = $("list"), q = $("q");
  // ?edit=1 일 때만 켜지는 편집 모드. 평소 허브(edit 파라미터 없음)는 아무것도 달라지지 않는다.
  const EDITING = new URLSearchParams(location.search).get("edit") === "1";
  let edit = null;
  const cssOf = tab => TABS.find(t => t.탭 === tab).css;
  // ⭐ 즐겨찾기와 📦 보관함은 이 브라우저(localStorage)에만 저장한다. 열쇠는 카드의 주소.
  const FAV_KEY = "hg_hub_favorites_v1";
  const ARCHIVE_KEY = "hg_hub_archived_v1";
  const DRAFT_KEY = "hg_hub_edit_draft_v1";
  const REGULAR_TAB_NAMES = REGULAR_TABS.map(t => t.탭);
  const readSet = key => {
    try { const v = JSON.parse(localStorage.getItem(key) || "[]"); return new Set(Array.isArray(v) ? v.filter(u => typeof u === "string") : []); }
    catch { return new Set(); }
  };
  const writeSet = (key, set) => { try { localStorage.setItem(key, JSON.stringify([...set])); } catch {} };
  let favorites = readSet(FAV_KEY);
  let localArchived = readSet(ARCHIVE_KEY);

  /* ---------- ‘+ 카드 추가’(2026-12-30) 공통 규칙 ----------
     ?edit=1에서 추가한 카드는 편집 초안(hg_hub_edit_draft_v1)의 customItems에 이 브라우저에만 저장되고,
     편집 모드가 아닐 때도 이 브라우저에서는 평소 허브에 함께 보인다. 아래 검사는 저장된 값을 다시 읽을 때도 똑같이 거친다. */
  const CARD_LIMITS = { name: 60, desc: 200, url: 500, icon: 12, items: 200 };
  const cleanText = (v, max) => [...String(v == null ? "" : v).replace(/\s+/g, " ").trim()].slice(0, max).join("");
  const cleanIcon = v => [...String(v == null ? "" : v).trim()].slice(0, CARD_LIMITS.icon).join("") || "🧭";
  // 카드 주소는 https:// · http:// 또는 저장소 안 상대주소만 허용한다. javascript: · data: 같은 주소는 막는다.
  const checkCardUrl = raw => {
    const url = String(raw == null ? "" : raw).trim();
    if (!url) return { ok: false, msg: "주소를 적어 주세요." };
    if (url.length > CARD_LIMITS.url) return { ok: false, msg: `주소가 너무 길어요(${CARD_LIMITS.url}자 이내).` };
    if (/[\u0000-\u001f\u007f]/.test(url)) return { ok: false, msg: "주소에 줄바꿈이나 제어 문자를 넣을 수 없어요." };
    if (url.includes("\\")) return { ok: false, msg: "주소에 역슬래시(\\)는 쓸 수 없어요." };
    if (/\s/.test(url)) return { ok: false, msg: "주소에는 공백을 넣을 수 없어요." };
    if (/[<>"'`]/.test(url)) return { ok: false, msg: "주소에 쓸 수 없는 글자가 들어 있어요." };
    if (/^https?:\/\//i.test(url)) {
      try {
        const u = new URL(url);
        if ((u.protocol === "http:" || u.protocol === "https:") && u.hostname) return { ok: true, url };
      } catch {}
      return { ok: false, msg: "http:// 또는 https:// 주소를 다시 확인해 주세요." };
    }
    if (/^[a-z][a-z0-9+.-]*:/i.test(url)) return { ok: false, msg: "http:// · https:// 또는 저장소 안 상대주소만 넣을 수 있어요. (javascript:·data: 등은 안 됩니다)" };
    if (url.startsWith("//")) return { ok: false, msg: "‘//’로 시작하는 다른 사이트 주소는 넣을 수 없어요. https://를 붙여 주세요." };
    if (url.startsWith("/")) return { ok: false, msg: "‘/’로 시작하는 대신 저장소 안 상대주소(예: 새-폴더/)로 적어 주세요." };
    if (url.startsWith("#") || url.startsWith("?")) return { ok: false, msg: "이동할 페이지 주소(예: 새-폴더/ 또는 파일.html)를 적어 주세요." };
    let decoded;
    try { decoded = decodeURIComponent(url); } catch { return { ok: false, msg: "주소를 해석할 수 없어요. 주소를 다시 확인해 주세요." }; }
    if (/[\u0000-\u001f\u007f]/.test(decoded)) return { ok: false, msg: "주소에 줄바꿈이나 제어 문자를 넣을 수 없어요." };
    const path = decoded.split(/[?#]/)[0];
    if (path.split("/").some(seg => seg === "..")) return { ok: false, msg: "‘..’로 저장소 밖을 가리키는 주소는 넣을 수 없어요." };
    if (!path.replace(/^\.\//, "").trim()) return { ok: false, msg: "이동할 페이지 주소를 적어 주세요." };
    return { ok: true, url };
  };
  // 저장된 ‘내가 추가한 카드’ 목록에서 안전한 값만 남긴다. 망가진 값·중복 주소·허브에 이미 있는 주소는 버린다.
  const cleanCustomCards = (rawList, baseUrls) => {
    if (!Array.isArray(rawList)) return [];
    const out = [], seen = new Set();
    for (const raw of rawList.slice(0, CARD_LIMITS.items)) {
      if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
      const 탭 = typeof raw.탭 === "string" ? raw.탭 : "";
      const 묶음 = typeof raw.묶음 === "string" ? [...raw.묶음.replace(/\s+/g, " ").trim()].slice(0, 30).join("") : "";
      const 이름 = cleanText(raw.이름, CARD_LIMITS.name);
      const 설명 = cleanText(raw.설명, CARD_LIMITS.desc);
      const check = checkCardUrl(raw.주소);
      if (!이름 || !설명 || !묶음 || !REGULAR_TAB_NAMES.includes(탭) || !check.ok) continue;
      if (seen.has(check.url) || baseUrls.has(check.url)) continue;
      seen.add(check.url);
      out.push({ 주소: check.url, 이름, 설명, 그림: cleanIcon(raw.그림), 탭, 묶음 });
    }
    return out;
  };
  const readStoredCustomCards = () => {
    try {
      const raw = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
      return raw && typeof raw === "object" && !Array.isArray(raw)
        ? cleanCustomCards(raw.customItems, new Set(data.자료.map(x => x.주소))) : [];
    } catch { return []; }
  };
  // 편집 모드면 createEditMode가 초안에 맞춰 갱신하고, 평소 허브는 저장된 값만 읽는다.
  let customCards = readStoredCustomCards().map(c => ({ ...c, 내카드: true }));
  const allItems = () => data.자료.concat(customCards);
  // links.js에 숨김: true · 보관: true · 탭: "보관" 중 하나로 적은 자료도 보관함에 들어간다.
  const isStaticArchived = item => item.숨김 === true || item.보관 === true || item.탭 === "보관";
  const isArchived = item => isStaticArchived(item) || localArchived.has(item.주소);
  const isFav = item => favorites.has(item.주소);
  const activeItems = () => allItems().filter(x => !isArchived(x));
  const archivedItems = () => allItems().filter(isArchived);
  // 세부분류 칩은 보관하지 않은 카드가 있는 묶음만 보여 준다(편집 모드에서는 묶음 구조가 그대로 보이도록 전체 자료를 본다).
  const subjectSubs = () => SUBJECT_SUBS.filter(s => (EDITING ? allItems() : activeItems()).some(x => x.탭 === SUBJECT_TAB && x.묶음 === s.이름));
  const subFromHash = () => {
    const m = /^#subject-([a-z]+)$/.exec(location.hash);
    return m ? SUBJECT_SUBS.find(s => s.id === m[1]) : null;
  };

  // 화면 조각은 모두 textContent로 넣어 목록의 글자가 코드로 실행되지 않게 한다.
  const el = (tag, props = {}, ...kids) => {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (v === false || v == null) continue;
      if (k === "class") node.className = v; else node.setAttribute(k, v === true ? "" : v);
    }
    node.append(...kids.filter(k => k != null && k !== false));
    return node;
  };
  const NS = "http://www.w3.org/2000/svg";
  const svgUse = (cls, box, ref) => {
    const s = document.createElementNS(NS, "svg"), u = document.createElementNS(NS, "use");
    s.setAttribute("class", cls); s.setAttribute("viewBox", box); s.setAttribute("aria-hidden", "true");
    u.setAttribute("href", "hub/icons.svg#" + ref); s.append(u); return s;
  };

  let known = new Set();
  const iconId = emoji => "i-" + [...emoji].map(c => c.codePointAt(0).toString(16)).filter(c => c !== "fe0f").join("-");
  // 자세히 카드의 배경: 등고선 지도에서 서로 다른 자리를 잘라 쓴다.
  const spots = ["42% 34%", "66% 62%", "89% 30%", "30% 78%", "53% 20%", "77% 50%", "35% 52%", "60% 84%", "95% 88%"];
  const picture = (item, n, big) => {
    const id = iconId(item.그림 || "🧭");
    return el("span", { class: "pic", "aria-hidden": "true", style: big && "--at:" + spots[n % spots.length] },
      !known.size || known.has(id) ? svgUse("em", "0 0 32 32", id) : el("b", {}, item.그림));
  };

  const isOut = url => /^https?:/i.test(url);
  const link = (item, ...kids) => el("a", { href: item.주소, ...(isOut(item.주소) ? { target: "_blank", rel: "noopener noreferrer" } : {}) },
    ...kids, isOut(item.주소) && el("span", { class: "sr" }, " (새 창)"));
  const maker = item => item.탭 === "AI" ? item.원작자 : "원작자 " + item.원작자;

  // 화면 아래 잠깐 뜨는 안내 줄. 별·보관을 누른 결과를 알려 준다.
  let toastTimer = 0;
  const toast = text => {
    let node = $("hg-toast");
    if (!node) { node = el("div", { id: "hg-toast", class: "hg-toast", role: "status", "aria-live": "polite" }); document.body.append(node); }
    node.textContent = text; node.classList.add("on");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => node.classList.remove("on"), 3400);
  };
  const toggleFav = item => {
    if (favorites.has(item.주소)) { favorites.delete(item.주소); toast("☆ " + item.이름 + " 즐겨찾기에서 뺐어요"); }
    else { favorites.add(item.주소); toast("★ " + item.이름 + " 즐겨찾기에 추가했어요"); }
    writeSet(FAV_KEY, favorites); render();
  };
  const archiveItem = item => {
    localArchived.add(item.주소); writeSet(ARCHIVE_KEY, localArchived);
    toast("📦 " + item.이름 + " 보관함으로 숨겼어요 · 보관 탭에서 되돌릴 수 있어요"); render();
  };
  const restoreItem = item => {
    localArchived.delete(item.주소); writeSet(ARCHIVE_KEY, localArchived);
    toast("↩ " + item.이름 + " 원래 자리로 꺼냈어요"); render();
  };
  const stop = fn => e => { e.preventDefault(); e.stopPropagation(); fn(); };
  // ☆/★ 즐겨찾기 단추. 카드의 링크를 따라가지 않도록 클릭을 멈춘다.
  const starBtn = item => {
    const on = isFav(item);
    const b = el("button", { type: "button", class: "ic hg-star", "aria-pressed": String(on), "aria-label": item.이름 + " 즐겨찾기", title: on ? "즐겨찾기에서 빼기" : "즐겨찾기에 추가" },
      el("span", { "aria-hidden": "true" }, on ? "★" : "☆"));
    b.addEventListener("click", stop(() => toggleFav(item)));
    return b;
  };
  // 📦 보관 단추. 편집 모드에서는 ‘보관’ 글자가 함께 보인다.
  const archBtn = item => {
    const b = el("button", { type: "button", class: "ic hg-arch", "aria-label": item.이름 + " 보관함으로 숨기기", title: "보관함으로 숨기기" },
      el("span", { "aria-hidden": "true" }, "📦"), el("span", { class: "lbl", "aria-hidden": "true" }, "보관"));
    b.addEventListener("click", stop(() => archiveItem(item)));
    return b;
  };
  const restoreBtn = item => {
    const b = el("button", { type: "button", class: "restore", "aria-label": item.이름 + " 보관함에서 꺼내기", title: "원래 자리로 꺼내기" }, "↩ 복원");
    b.addEventListener("click", stop(() => restoreItem(item)));
    return b;
  };

  // 제작일·제작도구는 links.js에 기록만 남기고 화면 배지로는 보여 주지 않는다. 화면에는 업데이트 날짜만 쓴다.
  const hasOrigin = item => Boolean(item.제작일 || item.제작도구);
  const isDate = s => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
  // 최근 7일 안에 처음 만들었거나 고친 자료에는 작은 ★ 배지를 붙인다. 화면을 여는 날을 기준으로 계산한다.
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const within7Days = s => {
    if (!isDate(s)) return false;
    const [y, m, d] = s.split("-").map(Number);
    const diff = (today - Date.UTC(y, m - 1, d)) / 86400000;
    return diff >= 0 && diff < 7;
  };
  const isFresh = item => within7Days(item.업데이트) || within7Days(item.제작일);
  const freshTag = () => el("span", { class: "recent", title: "최근 7일 안에 새로 만들었거나 고친 자료" }, "★ 최근");
  const time = d => el("time", { datetime: d }, d);
  const updated = item => !item.원작자 && isDate(item.업데이트) && ["업데이트 ", time(item.업데이트)];

  // 제작 연대기: 카드에 기록된 제작일(처음 만든 날)과 업데이트 날, 허브 소식만 쓴다. 시각은 지어내지 않는다.
  const dayOf = item => isDate(item.제작일) ? item.제작일 : "미확인";
  const dowOf = d => WEEKDAYS[new Date(d + "T00:00:00Z").getUTCDay()];
  const hubNews = data.허브소식 || [];
  const events = () => {
    const out = hubNews.map(x => ({ date: x.날짜, kind: "허브", item: x }));
    for (const x of allItems()) {
      if (isArchived(x)) continue; // 보관한 자료는 보관 탭에만 보인다.
      if (hasOrigin(x)) out.push({ date: dayOf(x), kind: "제작", item: x });
      if (isDate(x.업데이트) && x.업데이트 !== x.제작일) out.push({ date: x.업데이트, kind: "업데이트", item: x });
    }
    return out;
  };
  // 날짜는 최신순(YYYY-MM-DD 문자열 비교), 날짜 미확인은 맨 아래. 같은 날 안에서는 자료 순서를 지킨다.
  const byDay = list => {
    const m = new Map();
    for (const e of list) { if (!m.has(e.date)) m.set(e.date, []); m.get(e.date).push(e); }
    return [...m].sort((a, b) => (a[0] === "미확인") - (b[0] === "미확인") || b[0].localeCompare(a[0]));
  };

  // 한 줄 목록의 카드. 오른쪽에 ☆/★ 즐겨찾기와 📦 보관 단추를 붙인다.
  // opts.noEdit: 즐겨찾기 줄처럼 편집 모드에서도 끌기·옮기기 손잡이를 붙이지 않을 곳.
  const row = (item, n, opts = {}) => el("li", { class: "row " + cssOf(item.탭), ...(EDITING && !opts.noEdit ? { "data-hg-url": item.주소 } : {}) },
    link(item, picture(item, n),
      el("span", {}, el("span", { class: "t" }, item.이름, isFresh(item) && freshTag()),
        item.원작자 ? el("small", { class: "maker" }, maker(item)) : item.내카드 ? el("small", { class: "mine" }, "내가 추가한 카드") : updated(item) && el("small", {}, ...updated(item)))),
    el("span", { class: "rt" }, starBtn(item), archBtn(item)));

  // mode === "archive"면 보관 탭의 카드: ☆ 대신 원래 자리 안내와 [복원] 단추를 붙이고, 편집 손잡이는 달지 않는다.
  const card = (item, n, words, mode) => {
    let subs = item.더보기 || [], open = false;
    if (words && item.펼침제목) {
      const hit = subs.filter(s => words.every(w => s.이름.toLowerCase().includes(w)));
      if (hit.length) { subs = hit; open = true; }
    }
    const more = !subs.length ? null : item.펼침제목
      ? el("details", { class: "more", open }, el("summary", {}, open ? `찾은 자료 ${subs.length}개` : item.펼침제목),
          el("ol", {}, ...subs.map(s => el("li", {}, link(s, s.이름)))))
      : el("div", { class: "more" }, ...subs.map(s => link(s, s.이름)));
    const inArchive = mode === "archive";
    const tools = el("div", { class: "tools" }, ...(inArchive
      ? [isStaticArchived(item) ? el("span", { class: "arch-fixed" }, "파일에서 숨김") : restoreBtn(item)]
      : [starBtn(item), archBtn(item)]));
    const origin = inArchive && el("span", { class: "when" },
      "원래 자리 · " + (item.탭 === "보관" ? item.묶음 : item.탭 + " › " + item.묶음));
    return el("article", { class: "card " + cssOf(item.탭), ...(EDITING && !inArchive ? { "data-hg-url": item.주소 } : {}) }, picture(item, n, true),
      el("div", {},
        el("h3", {}, link(item, item.이름, isFresh(item) && freshTag(), isOut(item.주소) && el("span", { class: "out", "aria-hidden": "true" }, "↗"))),
        el("p", {}, item.설명),
        el("p", { class: "by" },
          item.원작자 ? el("span", { class: "maker" }, maker(item)) : item.내카드 ? el("b", {}, "내가 추가한 카드") : el("b", {}, "직접 만든 자료"),
          updated(item) && el("span", { class: "when" }, ...updated(item)),
          item.원작자 && isDate(item.확인일) && el("span", { class: "when" }, "주소 확인 ", time(item.확인일)),
          origin)),
      more, tools);
  };

  // 전체 화면에서는 탭마다 묶음 제목과 자료를 함께 표시한다. 묶음이 하나뿐이면 제목을 줄인다.
  const groupRows = (items, tab) => {
    // 편집 모드: 빈 새 묶음까지 모든 묶음을 제목과 함께 보여 주고, 묶음마다 data 속성을 붙인다.
    if (EDITING) return el("div", { class: "subs" }, ...edit.groups(tab).map(name => {
      const rows = items.filter(x => x.묶음 === name).map(x => row(x, items.indexOf(x)));
      return el("section", { "data-hg-tab": tab, "data-hg-group": name },
        el("h3", {}, name, el("small", {}, rows.length + "개")),
        rows.length ? el("ul", { class: "rows" }, ...rows)
          : el("p", { class: "hg-empty" }, "아직 카드가 없습니다. 카드의 옮기기 목록에서 이 묶음을 고르면 여기로 옮겨집니다."));
    }));
    const groups = new Map();
    items.forEach((item, index) => {
      if (!groups.has(item.묶음)) groups.set(item.묶음, []);
      groups.get(item.묶음).push(row(item, index));
    });
    if (groups.size === 1) return el("ul", { class: "rows" }, ...[...groups.values()][0]);
    return el("div", { class: "subs" }, ...Array.from(groups, ([name, rows]) =>
      el("section", {}, el("h3", {}, name, el("small", {}, rows.length + "개")),
        el("ul", { class: "rows" }, ...rows))));
  };

  // 최근 업데이트: 직접 만든 자료 5건과 허브 소식 3건. 같은 날이면 바꾼 내용이 적힌 자료를 먼저 보여 준다.
  const recent = () => activeItems().filter(x => !x.원작자 && isDate(x.업데이트))
    .sort((a, b) => b.업데이트.localeCompare(a.업데이트) || Boolean(b.업데이트메모) - Boolean(a.업데이트메모)).slice(0, 5);
  const newsBody = () => {
    const days = byDay(recent().map(x => ({ date: x.업데이트, item: x })));
    return [
      ...days.map(([date, evs]) => el("section", {}, el("h3", {}, time(date)),
        el("ul", {}, ...evs.map(e => el("li", {}, link(e.item, e.item.이름), e.item.업데이트메모 && el("small", {}, e.item.업데이트메모)))))),
      hubNews.length > 0 && el("section", { class: "hub-news" }, el("h3", {}, "허브 소식"),
        el("ul", {}, ...hubNews.slice(0, 3).map(x => el("li", {}, x.내용, el("small", {}, time(x.날짜)))))),
      el("a", { class: "all-news", href: "#" + TIMELINE.id }, "제작 연대기 전체 보기")
    ];
  };
  // 넓은 화면: 오른쪽에 붙는 얇은 패널. 접은 상태는 이 브라우저에만 기억한다.
  const NEWS_KEY = "happygeo-news";
  const newsPanel = () => {
    let shut = false;
    try { shut = localStorage.getItem(NEWS_KEY) === "shut"; } catch {}
    const label = el("span", {}, "최근 업데이트"), hint = el("span", { class: "hint" });
    const button = el("button", { type: "button", "aria-controls": "news-body" }, label, hint);
    const body = el("div", { id: "news-body", class: "news-body" }, ...newsBody());
    const panel = el("aside", { class: "news", "aria-label": "최근 업데이트" }, button, body);
    const set = () => {
      panel.classList.toggle("shut", shut); body.hidden = shut;
      hint.textContent = shut ? "펼치기" : "접기";
      button.setAttribute("aria-expanded", String(!shut));
    };
    button.addEventListener("click", () => { shut = !shut; set(); try { localStorage.setItem(NEWS_KEY, shut ? "shut" : "open"); } catch {} });
    set();
    return panel;
  };
  // 좁은 화면: 한 줄 단추를 누르면 아래에서 시트가 올라온다.
  const newsSheet = () => {
    const last = recent()[0];
    if (!last) return null;
    const close = el("button", { type: "button", class: "sheet-close" }, "닫기");
    const sheet = el("dialog", { class: "sheet", "aria-label": "최근 업데이트" },
      el("div", { class: "sheet-head" }, el("h2", {}, "최근 업데이트"), close), el("div", { class: "news-body" }, ...newsBody()));
    const open = el("button", { type: "button", class: "news-open", "aria-haspopup": "dialog" }, el("b", {}, "최근 업데이트"), time(last.업데이트));
    open.addEventListener("click", () => sheet.showModal());
    close.addEventListener("click", () => sheet.close());
    sheet.addEventListener("click", e => { if (e.target === sheet || e.target.closest("a")) sheet.close(); });
    return el("div", { class: "news-line" }, open, sheet);
  };

  // 교과 탭 안에서 세부분류 사이를 옮겨 다니는 칩.
  const subnav = (all, activeId) => {
    const subs = subjectSubs();
    if (!subs.length) return null;
    const pill = (href, label, n, current) => el("a", { class: "subpill", href, "aria-current": current ? "page" : null },
      label, n != null && el("span", {}, String(n)));
    return el("nav", { class: "subnav subject", "aria-label": "교과 세부분류" },
      pill("#subject", "전체", null, !activeId),
      ...subs.map(s => pill("#subject-" + s.id, s.그림 + " " + s.이름,
        all.filter(x => x.묶음 === s.이름).length, activeId === s.id)));
  };

  // ⭐ 즐겨찾기 줄: 이 화면(전체 또는 각 탭)에서 별을 누른, 보관하지 않은 자료만 모은다. 없으면 아예 그리지 않는다.
  const favSection = items => !items.length ? null : el("section", { class: "favsec", "aria-label": "즐겨찾기" },
    el("h2", {}, "⭐ 즐겨찾기", el("small", {}, items.length + "개")),
    el("ul", { class: "rows favrows" }, ...items.map(x => row(x, allItems().indexOf(x), { noEdit: true }))));

  // 📦 보관 탭: 보관한 자료만 보여 주고, 카드마다 [복원] 단추를 단다.
  const archiveView = () => {
    const items = archivedItems();
    if (!items.length) return el("div", { class: "archive-view empty" },
      el("h2", {}, "📦 보관"),
      el("p", { class: "archive-lead" }, "보관한 자료가 없어요"),
      el("p", {}, "카드의 📦 보관 단추를 누르면 이곳에 모입니다. 보관한 자료는 전체·다른 메뉴·검색에서 숨겨지고, 여기서 언제든 꺼낼 수 있어요."));
    return el("div", { class: "archive-view" },
      el("h2", { class: "archive-title" }, "📦 보관한 자료", el("small", {}, items.length + "개")),
      el("p", { class: "archive-note" }, "보관한 자료는 전체·다른 메뉴·검색에 나오지 않아요. 복원을 누르면 원래 자리로 돌아갑니다."),
      el("div", { class: "cards" }, ...items.map(x => card(x, allItems().indexOf(x), null, "archive"))));
  };

  const overview = () => el("div", { class: "home" },
    newsSheet(),
    el("div", { class: "regions" },
      favSection(activeItems().filter(isFav)),
      ...REGULAR_TABS.map(t => {
        const items = EDITING ? edit.itemsForTab(t.탭) : activeItems().filter(x => x.탭 === t.탭);
        if (!EDITING && !items.length) return null;
        return el("section", { class: "region " + t.css },
          el("h2", {}, el("a", { href: "#" + t.id }, t.탭), el("a", { class: "go", href: "#" + t.id, "aria-label": t.탭 + " 자세히 보기" }, "자세히 보기")),
          groupRows(items, t.탭));
      })),
    newsPanel());

  const timelineView = () => {
    const days = byDay(events());
    return el("div", { class: "tl" },
      el("h2", { class: "tl-title" }, "제작 연대기"),
      el("p", { class: "tl-note" }, "처음 만든 날과 마지막으로 고친 날을 최신순으로 모았습니다. 날짜를 확인할 수 없는 자료는 맨 아래에 두었습니다."),
      ...days.map(([date, evs]) => {
        const cards = evs.filter(e => e.kind === "제작").map(e => e.item);
        const updates = evs.filter(e => e.kind === "업데이트");
        const news = evs.filter(e => e.kind === "허브");
        const count = [cards.length && `새 자료 ${cards.length}개`, updates.length && `업데이트 ${updates.length}건`].filter(Boolean).join(" · ");
        return el("section", { class: "group tl-day" },
          el("h2", { class: "tl-date" },
            el("time", date === "미확인" ? {} : { datetime: date }, date === "미확인" ? "날짜 미확인" : date),
            date !== "미확인" && el("small", {}, dowOf(date) + "요일"),
            el("span", { class: "tl-count" }, count)),
          (news.length || updates.length) ? el("ul", { class: "tl-ups" },
            ...news.map(e => el("li", {}, el("b", {}, "허브"), " " + e.item.내용)),
            ...updates.map(e => el("li", {}, link(e.item, e.item.이름), e.item.업데이트메모 && el("small", {}, e.item.업데이트메모)))) : null,
          cards.length ? el("div", { class: "cards" }, ...cards.map(x => card(x, allItems().indexOf(x)))) : null);
      }));
  };

  const detail = t => {
    if (t === TIMELINE) return [timelineView()];
    if (t.id === "archive") return [archiveView()];
    const all = EDITING ? edit.itemsForTab(t.탭) : activeItems().filter(x => x.탭 === t.탭);
    const isSubject = t.탭 === SUBJECT_TAB, sub = t.sub;
    const groups = sub ? [sub.이름] : (EDITING ? edit.groups(t.탭) : [...new Set(all.map(x => x.묶음))]);
    const shown = groups.reduce((n, g) => n + all.filter(x => x.묶음 === g).length, 0);
    const body = [
      isSubject && subnav(all, sub ? sub.id : ""),
      ...groups.map(g => {
        const gItems = all.filter(x => x.묶음 === g);
        if (!gItems.length && !EDITING) return null;
        return el("section", { class: "group", ...(EDITING ? { "data-hg-tab": t.탭, "data-hg-group": g } : {}) }, el("h2", {}, g),
          gItems.length ? el("div", { class: "cards" }, ...gItems.map(x => card(x, all.indexOf(x))))
            : el("p", { class: "hg-empty" }, "아직 카드가 없습니다. 카드의 옮기기 목록에서 이 묶음을 고르면 여기로 옮겨집니다."));
      })
    ].filter(Boolean);
    // 보여 줄 카드가 하나도 없으면(모두 보관함에 있으면) 세부분류 칩이 있어도 빈 상태 안내를 보여 준다.
    if (!shown) body.push(el("div", { class: "none" },
      el("p", { role: "status" }, "이 메뉴의 자료가 모두 보관함에 있어요."),
      el("a", { class: "arch-link", href: "#archive" }, "📦 보관함 보기")));
    // ⭐ 즐겨찾기 줄을 맨 위에 둔다(보관하지 않은 이 탭의 별표 자료만, 없으면 숨김).
    return [favSection(activeItems().filter(x => x.탭 === t.탭 && isFav(x))), ...body].filter(Boolean);
  };

  const search = text => {
    const words = text.toLowerCase().split(/\s+/).filter(Boolean);
    const source = EDITING ? edit.items() : activeItems(); // 보관한 자료는 검색에도 나오지 않는다.
    const hits = source.flatMap((x, i) => {
      const own = [x.탭, x.묶음, x.이름, x.설명, x.검색어 || "", x.원작자 || (x.내카드 ? "내가 추가한 카드" : "직접 만든 자료")].join(" ").toLowerCase();
      // 제목과 하위 링크를 함께 검색하되 서로 다른 하위 링크의 단어는 섞지 않는다.
      const rest = words.filter(w => !own.includes(w));
      if (!rest.length) return [card(x, i, words)];
      if ((x.더보기 || []).some(s => rest.every(w => s.이름.toLowerCase().includes(w))))
        return [card(x, i, rest)];
      return [];
    });
    if (hits.length) return [el("section", { class: "found" }, el("h2", { role: "status" }, `‘${text}’ 자료 ${hits.length}개`),
      el("div", { class: "cards", style: "margin-top:16px" }, ...hits))];
    const clear = el("button", { type: "button" }, "검색어 지우기");
    clear.addEventListener("click", () => { q.value = ""; render(); q.focus(); });
    return [el("div", { class: "none" }, el("p", { role: "status" }, `‘${text}’에 맞는 자료가 없습니다. 낱말을 줄여서 찾아보세요.`), clear)];
  };

  const current = () => {
    const s = subFromHash();
    if (s) return { 탭: SUBJECT_TAB, id: "subject-" + s.id, css: "subject", sub: s };
    return [...TABS, TIMELINE].find(t => "#" + t.id === location.hash) || TABS[0];
  };
  // 분류 칩(#peaks)의 숫자: 보관한 자료는 빼고 센다. 보관 탭만 보관한 자료 수를 센다.
  const peakCount = tab => tab.id === "archive" ? archivedItems().length
    : EDITING ? edit.itemsForTab(tab.탭).length : activeItems().filter(x => x.탭 === tab.탭).length;
  const updatePeaks = () => {
    for (const a of $("peaks").children) {
      const tab = TABS.find(t => "#" + t.id === a.getAttribute("href")), small = a.querySelector("small");
      if (tab && small) small.textContent = peakCount(tab) + "개";
    }
  };
  function render() {
    const text = q.value.trim(), t = current();
    const tabId = t.sub ? "subject" : t.id;
    document.body.dataset.view = text ? "search" : tabId;
    document.title = text ? `${t.탭} · ${data.이름}` : t.sub ? `${t.sub.이름} · ${data.이름}` : t.id === "all" ? data.이름 : `${t.탭} · ${data.이름}`;
    for (const a of $("tabs").children) a.toggleAttribute("aria-current", !text && a.hash === "#" + tabId);
    for (const a of $("tabs").children) if (a.hasAttribute("aria-current")) a.setAttribute("aria-current", "page");
    // 좁은 화면: 지금 고른 탭(예: 맨 끝의 보관)이 가로 스크롤 안에 다 보이도록 살짝 밀어 준다.
    const tabsEl = $("tabs"), curTab = tabsEl.querySelector('a[aria-current="page"]');
    if (!text && curTab && tabsEl.scrollWidth > tabsEl.clientWidth) {
      const tBox = tabsEl.getBoundingClientRect(), aBox = curTab.getBoundingClientRect();
      if (aBox.left < tBox.left) tabsEl.scrollLeft += aBox.left - tBox.left - 8;
      else if (aBox.right > tBox.right) tabsEl.scrollLeft += aBox.right - tBox.right + 8;
    }
    list.replaceChildren(...(text ? search(text) : t.id === "all" ? [overview()] : detail(t)));
    updatePeaks();
    if (EDITING) edit.afterRender();
  }

  // 제목 글자별 풍경(span)을 유지하기 위해 site-name 텍스트는 index.html의 것을 쓴다.
  $("site-intro").textContent = data.소개;
  $("tabs").append(...TABS.map(t => el("a", { href: "#" + t.id, class: t.css }, t.탭)));
  $("peaks").append(...TABS.slice(1).map(t => el("a", { href: "#" + t.id, class: t.css }, t.탭, el("small", {}, ""))));

  // 바깥 사이트 주소를 마지막으로 모두 확인한 날(가장 오래된 확인일)을 바닥글에 적는다.
  const checks = data.자료.filter(x => isOut(x.주소) && x.원작자).map(x => x.확인일);
  if (checks.length && checks.every(isDate)) $("checked").textContent = `바깥 사이트 주소는 ${checks.sort()[0]}에 확인했습니다.`;

  // 같은 탭을 다시 눌러도 검색을 해제한다.
  document.addEventListener("click", e => {
    const a = e.target.closest("a");
    if (!a || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey ||
        !a.matches("#tabs a, #peaks a, #site-name") || a.hash !== location.hash) return;
    e.preventDefault();
    q.value = ""; render(); scrollTo(0, 0);
  });
  // 뒤로가기: 허브 안에서 오간 화면만 되돌아간다. 뒤로 갈 기록이 없으면
  // 벽지·바깥 페이지로 나가지 않고 제자리(맨 위)로 돌아간다.
  let hubStep = 0;
  const stepInState = () => {
    try { const s = history.state; return s && s.hgHub === true && Number.isInteger(s.hgStep) ? s.hgStep : null; }
    catch { return null; }
  };
  const markStep = n => {
    hubStep = n;
    try {
      const prev = history.state && typeof history.state === "object" ? history.state : {};
      history.replaceState({ ...prev, hgHub: true, hgStep: n }, "");
    } catch {}
  };
  const backBtn = $("back");
  if (backBtn) backBtn.addEventListener("click", () => {
    if (hubStep > 0) { history.back(); return; }
    const home = "#" + TABS[0].id;
    // 전체 첫 화면에서 검색 중이면 뒤로가기로 검색어를 지운다.
    if ((!location.hash || location.hash === home || location.hash === "#list") && q.value.trim()) {
      q.value = ""; render(); scrollTo(0, 0);
      return;
    }
    if (location.hash && location.hash !== home && location.hash !== "#list") {
      // 첫 화면이 아닌 주소로 바로 들어온 경우: 기록을 새로 쌓지 않고 첫 화면으로 돌아간다.
      try {
        const prev = history.state && typeof history.state === "object" ? history.state : {};
        history.replaceState({ ...prev, hgHub: true, hgStep: 0 }, "", home);
        hubStep = 0; q.value = ""; render(); scrollTo(0, 0);
        return;
      } catch {}
    }
    scrollTo({ top: 0, behavior: "smooth" });
  });
  if (stepInState() == null) markStep(0); else hubStep = stepInState();

  // 탭줄이 가로로 넘칠 때만 오른쪽 가장자리 흐림 단서를 보여 준다 (넘치지 않으면 그대로).
  const tabsEl = $("tabs");
  const syncTabFade = () => {
    tabsEl.classList.toggle("fade-right", tabsEl.scrollWidth - tabsEl.clientWidth - tabsEl.scrollLeft > 1);
  };
  tabsEl.addEventListener("scroll", syncTabFade, { passive: true });
  addEventListener("resize", syncTabFade);
  if (typeof ResizeObserver === "function") new ResizeObserver(syncTabFade).observe(tabsEl);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(syncTabFade).catch(() => {});

  addEventListener("hashchange", () => {
    if (location.hash === "#list") return;
    const s = stepInState();
    if (s == null) markStep(hubStep + 1); else hubStep = s;
    q.value = ""; render(); scrollTo(0, 0);
  });
  q.addEventListener("input", render);
  if (EDITING) edit = createEditMode();
  render(); syncTabFade();

  // 그림 모음에 없는 이모지는 기기의 이모지로 보여 준다.
  fetch("hub/icons.svg").then(r => r.ok ? r.text() : "").then(s => {
    known = new Set([...s.matchAll(/<symbol id="([^"]+)"/g)].map(m => m[1]));
    if (allItems().some(x => !known.has(iconId(x.그림 || "🧭")))) render();
  }).catch(() => {});

  /* ---------- ?edit=1 편집 모드 ----------
     edit 파라미터가 없으면 이 함수는 불리지 않아 평소 허브의 화면·높이·동작이 하나도 달라지지 않는다.
     편집 초안은 이 브라우저의 localStorage(hg_hub_edit_draft_v1)에만 저장하고, 네트워크 저장이나 로그인은 하지 않는다.
     아래 [변경안 복사]·[JSON 저장]으로 내보낸 JSON을 채팅에 붙여 넣어 반영한다. */
  function createEditMode() {
    const TAB_ORDER = REGULAR_TAB_NAMES;
    const base = data.자료;
    const byUrl = new Map(base.map(x => [x.주소, x]));
    const baseUrls = new Set(byUrl.keys());
    const baseGroupsOf = {};
    for (const tab of TAB_ORDER) baseGroupsOf[tab] = [...new Set(base.filter(x => x.탭 === tab).map(x => x.묶음))];
    const keyOf = (tab, group) => tab + "||" + group;
    const emptyDraft = () => ({ v: 1, customItems: [], customGroups: [], groupOrder: {}, iconChanges: {}, moves: {}, order: {} });
    const loadDraft = () => {
      try {
        const raw = localStorage.getItem(DRAFT_KEY);
        if (!raw) return emptyDraft();
        const d = JSON.parse(raw);
        if (!d || typeof d !== "object" || Array.isArray(d)) return emptyDraft();
        return {
          v: 1,
          customItems: cleanCustomCards(d.customItems, baseUrls),
          customGroups: Array.isArray(d.customGroups)
            ? d.customGroups.filter(g => g && TAB_ORDER.includes(g.tab) && typeof g.name === "string" && g.name.trim()).map(g => ({ tab: g.tab, name: g.name.trim() })) : [],
          groupOrder: d.groupOrder && typeof d.groupOrder === "object" && !Array.isArray(d.groupOrder) ? d.groupOrder : {},
          iconChanges: d.iconChanges && typeof d.iconChanges === "object" && !Array.isArray(d.iconChanges)
            ? Object.fromEntries(Object.entries(d.iconChanges).filter(([u, v]) => byUrl.has(u) && typeof v === "string" && v.trim())) : {},
          moves: d.moves && typeof d.moves === "object" && !Array.isArray(d.moves)
            ? Object.fromEntries(Object.entries(d.moves).filter(([u, v]) => byUrl.has(u) && v && TAB_ORDER.includes(v.tab) && typeof v.group === "string" && v.group)) : {},
          order: d.order && typeof d.order === "object" && !Array.isArray(d.order) ? d.order : {}
        };
      } catch { return emptyDraft(); }
    };
    let draft = loadDraft();
    // 주소로 카드를 찾는다. byUrl은 links.js의 기본 카드, customOf는 내가 추가한 카드다.
    const customOf = url => draft.customItems.find(c => c.주소 === url);
    const findOf = url => byUrl.get(url) || customOf(url);
    // 주소를 객체의 열쇠로 쓸 때 __proto__ 같은 이름이 프로토타입을 찾지 않도록 직접 가진 열쇠만 본다.
    const ownOf = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key) ? obj[key] : undefined;
    // 편집 초안의 내 카드를 화면 밖(favSection·보관함 등)에서도 함께 보이게 맞춘다.
    const publishCustom = () => { customCards = draft.customItems.map(c => ({ ...c, 내카드: true })); };
    const save = () => { try { localStorage.setItem(DRAFT_KEY, JSON.stringify(draft)); } catch {} publishCustom(); };
    publishCustom();
    const basePlace = url => { const b = byUrl.get(url); if (b) return { tab: b.탭, group: b.묶음 }; const c = customOf(url); return c ? { tab: c.탭, group: c.묶음 } : { tab: TAB_ORDER[0], group: "" }; };
    const baseIcon = url => { const b = byUrl.get(url); if (b) return b.그림 || "🧭"; const c = customOf(url); return c ? c.그림 : "🧭"; };

    const placeOf = url => {
      const mv = ownOf(draft.moves, url);
      return mv ? { tab: mv.tab, group: mv.group } : basePlace(url);
    };
    const iconOf = url => ownOf(draft.iconChanges, url) || baseIcon(url);

    // 탭 안의 묶음 순서: 저장한 순서 → 기본 묶음 → 새 묶음 → 옮겨 온 카드가 있는 묶음.
    const groups = tab => {
      const names = new Set();
      for (const x of base) if (x.탭 === tab) names.add(x.묶음);
      for (const c of draft.customItems) if (c.탭 === tab) names.add(c.묶음);
      for (const g of draft.customGroups) if (g.tab === tab) names.add(g.name);
      for (const url of Object.keys(draft.moves)) if (byUrl.has(url) && placeOf(url).tab === tab) names.add(placeOf(url).group);
      const saved = Array.isArray(draft.groupOrder[tab]) ? draft.groupOrder[tab] : [];
      const out = [];
      for (const n of saved) if (names.has(n) && !out.includes(n)) out.push(n);
      for (const n of baseGroupsOf[tab]) if (!out.includes(n)) out.push(n);
      for (const c of draft.customItems) if (c.탭 === tab && !out.includes(c.묶음)) out.push(c.묶음);
      for (const g of draft.customGroups) if (g.tab === tab && !out.includes(g.name)) out.push(g.name);
      for (const url of Object.keys(draft.moves)) if (byUrl.has(url) && placeOf(url).tab === tab && !out.includes(placeOf(url).group)) out.push(placeOf(url).group);
      return out;
    };
    // 지금 (탭, 묶음)에 있는 카드들의 기본 순서: links.js 순서 뒤에 그 묶음에 넣은 내 카드가 온다.
    const membersOf = (tab, group) => {
      const out = base.filter(x => { const p = placeOf(x.주소); return p.tab === tab && p.group === group; }).map(x => x.주소);
      for (const c of draft.customItems) { const p = placeOf(c.주소); if (p.tab === tab && p.group === group) out.push(c.주소); }
      return out;
    };
    // 편집으로 정한 순서. 저장된 순서에 없는 카드(새로 옮겨 온 카드)는 뒤에 붙인다.
    const urlsOf = (tab, group) => {
      const members = membersOf(tab, group);
      const saved = Array.isArray(draft.order[keyOf(tab, group)]) ? draft.order[keyOf(tab, group)].filter(u => members.includes(u)) : [];
      return [...new Set([...saved, ...members])];
    };
    // 화면·검색에는 보관하지 않은 자료만 보인다. 내보내기(items)는 urlsOf를 그대로 써서 전체 자료가 남는다.
    const itemsForTab = tab => groups(tab).flatMap(g => urlsOf(tab, g).map(u => {
      const p = placeOf(u), src = findOf(u);
      return { ...src, 탭: p.tab, 묶음: p.group, 그림: iconOf(u), ...(byUrl.has(u) ? {} : { 내카드: true }) };
    })).filter(x => !isArchived(x));
    const items = () => TAB_ORDER.flatMap(itemsForTab);
    // 화면에 보이는(보관하지 않은) 카드만의 순서. ▲▼ 사용 가능 여부와 자리 바꾸기는 이 목록을 기준으로 한다.
    const visibleUrlsOf = (tab, group) => urlsOf(tab, group).filter(u => !isArchived(findOf(u)));

    const setIcon = (url, value) => {
      const v = [...String(value || "").trim()].slice(0, 12).join("");
      if (!v) { render(); return; }
      const c = customOf(url);
      if (c) { c.그림 = v; save(); render(); return; }
      if (v === baseIcon(url)) delete draft.iconChanges[url]; else draft.iconChanges[url] = v;
      save(); render();
    };
    const reorderItem = (url, dir) => {
      const p = placeOf(url), visible = visibleUrlsOf(p.tab, p.group), i = visible.indexOf(url), j = i + dir;
      if (i < 0 || j < 0 || j >= visible.length) return;
      // 보관한 카드는 건너뛰고, 화면에서 바로 이웃한 카드와 자리를 맞바꾼다.
      const all = urlsOf(p.tab, p.group), a = all.indexOf(url), b = all.indexOf(visible[j]);
      if (a < 0 || b < 0) return;
      all[a] = visible[j]; all[b] = url;
      draft.order[keyOf(p.tab, p.group)] = all; save(); render();
    };
    const reorderGroup = (tab, group, dir) => {
      const names = groups(tab), i = names.indexOf(group), j = i + dir;
      if (i < 0 || j < 0 || j >= names.length) return;
      names[i] = names[j]; names[j] = group;
      draft.groupOrder[tab] = names; save(); render();
    };
    // 카드 한 장을 다른 묶음(또는 같은 묶음의 다른 자리)으로 옮긴다.
    const placeItem = (url, tab, group, beforeUrl, after) => {
      const from = placeOf(url);
      draft.order[keyOf(from.tab, from.group)] = urlsOf(from.tab, from.group).filter(u => u !== url);
      const cust = customOf(url);
      // 내가 추가한 카드는 옮긴 자리가 곧 기본 자리가 된다(평소 허브에서도 그 묶음에 보이도록).
      if (cust) { cust.탭 = tab; cust.묶음 = group; }
      else {
        const b = basePlace(url);
        if (b.tab === tab && b.group === group) delete draft.moves[url]; else draft.moves[url] = { tab, group };
      }
      const next = urlsOf(tab, group).filter(u => u !== url);
      const i = beforeUrl ? next.indexOf(beforeUrl) : -1;
      if (i >= 0) next.splice(after ? i + 1 : i, 0, url); else next.push(url);
      draft.order[keyOf(tab, group)] = next;
    };
    const moveItem = (url, value) => {
      const cut = String(value).indexOf("||"); if (cut < 0) return;
      const tab = value.slice(0, cut), group = value.slice(cut + 2);
      const from = placeOf(url);
      if (from.tab === tab && from.group === group) return;
      placeItem(url, tab, group, null, true); save(); render();
    };
    const addCustomGroup = (tab, rawName) => {
      const name = String(rawName || "").trim().replace(/\s+/g, " ").slice(0, 30);
      if (!name) return { ok: false, msg: "새 묶음 이름을 적어 주세요." };
      if (groups(tab).includes(name)) return { ok: false, msg: `‘${tab} › ${name}’ 묶음은 이미 있습니다.` };
      draft.customGroups.push({ tab, name });
      draft.groupOrder[tab] = groups(tab);
      save(); render();
      return { ok: true, msg: `‘${tab} › ${name}’ 새 묶음을 만들었습니다. 카드의 옮기기 목록에서 고를 수 있어요.` };
    };

    const optionGroups = (selTab, selGroup) => TAB_ORDER.map(tab => el("optgroup", { label: tab },
      ...groups(tab).map(g => el("option", { value: keyOf(tab, g), ...(tab === selTab && g === selGroup ? { selected: true } : {}) }, g))));
    const focusIcon = box => { const inp = box.querySelector(".hg-icon"); if (inp) { inp.focus(); inp.select(); } };

    // 카드마다 붙는 편집 줄: ⋮⋮ 끌기 손잡이 · ▲ ▼ · 아이콘 입력 · 다른 묶음으로 옮기기 목록 (+ 내가 추가한 카드는 ✎ 수정 · 🗑 삭제)
    const buildCtl = url => {
      const p = placeOf(url), urls = visibleUrlsOf(p.tab, p.group), i = urls.indexOf(url), src = findOf(url);
      const handle = el("button", { type: "button", class: "hg-handle", "aria-label": "끌어서 옮기기", title: "꾹 누르거나 끌어서 옮기기" }, "⋮⋮");
      const up = el("button", { type: "button", class: "hg-btn hg-up", "aria-label": "이 카드 위로 옮기기", title: "위로" }, "▲");
      const down = el("button", { type: "button", class: "hg-btn hg-down", "aria-label": "이 카드 아래로 옮기기", title: "아래로" }, "▼");
      up.disabled = i <= 0; down.disabled = i >= urls.length - 1;
      up.addEventListener("click", () => reorderItem(url, -1));
      down.addEventListener("click", () => reorderItem(url, 1));
      const icon = el("input", { type: "text", class: "hg-icon", value: iconOf(url), "aria-label": src.이름 + " 아이콘 바꾸기", title: "아이콘(이모지) 바꾸기", autocomplete: "off", spellcheck: "false" });
      icon.addEventListener("change", () => setIcon(url, icon.value));
      icon.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); icon.blur(); } });
      const sel = el("select", { class: "hg-move", "aria-label": src.이름 + " 다른 묶음으로 옮기기", title: "다른 묶음으로 옮기기" }, ...optionGroups(p.tab, p.group));
      sel.value = keyOf(p.tab, p.group);
      sel.addEventListener("change", () => moveItem(url, sel.value));
      handle.addEventListener("pointerdown", e => startDrag(e, url));
      const ctl = el("div", { class: "hg-ctl" }, handle, up, down, el("label", { class: "hg-iconwrap" }, "아이콘", icon), sel);
      if (customOf(url)) {
        ctl.prepend(el("span", { class: "hg-tag" }, "내가 추가"));
        const editBtn = el("button", { type: "button", class: "hg-btn hg-cedit", "aria-label": src.이름 + " 카드 고치기", title: "이 카드 고치기" }, "✎ 수정");
        editBtn.addEventListener("click", () => openCardForm(url));
        const delBtn = el("button", { type: "button", class: "hg-btn hg-cdel", "aria-label": src.이름 + " 카드 지우기", title: "이 카드 지우기" }, "🗑 삭제");
        let armTimer = 0;
        delBtn.addEventListener("click", () => {
          if (!armTimer) {
            delBtn.textContent = "⚠️ 정말 삭제?"; delBtn.classList.add("hg-armed");
            armTimer = setTimeout(() => { armTimer = 0; delBtn.textContent = "🗑 삭제"; delBtn.classList.remove("hg-armed"); }, 4000);
            return;
          }
          clearTimeout(armTimer); armTimer = 0;
          const nm = src.이름;
          deleteCustom(url);
          toast("🗑 ‘" + nm + "’ 삭제했어요");
          render();
        });
        ctl.append(editBtn, delBtn);
      }
      return ctl;
    };
    const decorateItem = (box, url) => {
      const ctl = buildCtl(url);
      box.append(ctl);
      const pic = box.querySelector(".pic");
      if (pic) {
        pic.classList.add("hg-pic");
        pic.setAttribute("title", "눌러서 아이콘 바꾸기");
        pic.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); focusIcon(ctl); });
      }
    };
    // 묶음 제목 옆의 ▲ ▼ (묶음 순서 바꾸기).
    const decorateGroup = (sec, tab, group, canReorder) => {
      const head = sec.querySelector(":scope > h2, :scope > h3");
      if (!head) return;
      const names = groups(tab), i = names.indexOf(group);
      if (canReorder) {
        const up = el("button", { type: "button", class: "hg-btn hg-gup", "aria-label": group + " 묶음 위로", title: "묶음 순서 위로" }, "▲");
        const down = el("button", { type: "button", class: "hg-btn hg-gdown", "aria-label": group + " 묶음 아래로", title: "묶음 순서 아래로" }, "▼");
        up.disabled = i <= 0; down.disabled = i >= names.length - 1;
        up.addEventListener("click", () => reorderGroup(tab, group, -1));
        down.addEventListener("click", () => reorderGroup(tab, group, 1));
        head.append(el("span", { class: "hg-gctl" }, up, down));
      }
      if (draft.customGroups.some(g => g.tab === tab && g.name === group)) head.append(el("span", { class: "hg-tag" }, "새 묶음"));
    };

    // 끌어 옮기기: 데스크톱 마우스와 손가락 터치 모두 pointer 이벤트 하나로 처리한다.
    let drag = null;
    const clearDrop = () => { for (const n of document.querySelectorAll(".hg-drop-before,.hg-drop-after,.hg-drop-group")) n.classList.remove("hg-drop-before", "hg-drop-after", "hg-drop-group"); };
    const updateDrag = (x, y) => {
      if (!drag) return;
      clearDrop(); drag.target = null;
      const hit = document.elementFromPoint(x, y);
      if (!hit) return;
      const box = hit.closest("#list [data-hg-url]");
      if (box) {
        if (box === drag.srcEl) return;
        const r = box.getBoundingClientRect(), after = y > r.top + r.height / 2;
        drag.target = { type: "item", url: box.dataset.hgUrl, after };
        box.classList.add(after ? "hg-drop-after" : "hg-drop-before");
        return;
      }
      const sec = hit.closest("#list section[data-hg-group]");
      if (sec && sec.dataset.hgTab && sec.dataset.hgGroup) {
        drag.target = { type: "group", tab: sec.dataset.hgTab, group: sec.dataset.hgGroup };
        sec.classList.add("hg-drop-group");
      }
    };
    const endDrag = apply => {
      if (!drag) return;
      const d = drag; drag = null;
      d.srcEl.classList.remove("hg-dragging");
      clearDrop();
      if (!apply || !d.target) return;
      const p = placeOf(d.url);
      if (d.target.type === "item") {
        const to = placeOf(d.target.url);
        if (to.tab === p.tab && to.group === p.group) {
          const urls = urlsOf(p.tab, p.group).filter(u => u !== d.url);
          const i = urls.indexOf(d.target.url); if (i < 0) return;
          urls.splice(d.target.after ? i + 1 : i, 0, d.url);
          draft.order[keyOf(p.tab, p.group)] = urls;
        } else placeItem(d.url, to.tab, to.group, d.target.url, d.target.after);
      } else {
        if (d.target.tab === p.tab && d.target.group === p.group) return;
        placeItem(d.url, d.target.tab, d.target.group, null, true);
      }
      save(); render();
    };
    const startDrag = (e, url) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      e.preventDefault();
      if (drag) endDrag(false);
      const handle = e.currentTarget, srcEl = handle.closest("[data-hg-url]");
      if (!srcEl) return;
      drag = { url, srcEl, pointerId: e.pointerId, target: null };
      try { handle.setPointerCapture(e.pointerId); } catch {}
      srcEl.classList.add("hg-dragging");
      const move = ev => {
        if (!drag || ev.pointerId !== drag.pointerId) return;
        ev.preventDefault();
        const y = ev.clientY, edge = 80, bottom = innerHeight - 170;
        if (y < edge) scrollBy(0, -Math.ceil((edge - y) / 4));
        else if (y > bottom) scrollBy(0, Math.ceil((y - bottom) / 4));
        updateDrag(ev.clientX, ev.clientY);
      };
      const up = ev => {
        if (!drag || ev.pointerId !== drag.pointerId) return;
        removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", cancel);
        endDrag(true);
      };
      const cancel = () => {
        removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", cancel);
        endDrag(false);
      };
      addEventListener("pointermove", move, { passive: false });
      addEventListener("pointerup", up);
      addEventListener("pointercancel", cancel);
    };

    // 내보낼 변경안 JSON. 지금 화면 상태 전체(customItems · customGroups · groupOrder · iconChanges · moves · orderChanges · items)를 담는다.
    const payload = () => {
      const customGroups = draft.customGroups.map(g => ({ tab: g.tab, name: g.name }));
      const groupOrder = {}; for (const t of TAB_ORDER) groupOrder[t] = groups(t);
      const iconChanges = Object.keys(draft.iconChanges).filter(u => byUrl.has(u))
        .map(u => ({ name: byUrl.get(u).이름, url: u, from: baseIcon(u), to: draft.iconChanges[u] }));
      const moves = Object.keys(draft.moves).filter(u => byUrl.has(u))
        .map(u => ({ name: byUrl.get(u).이름, url: u, from: basePlace(u), to: { tab: draft.moves[u].tab, group: draft.moves[u].group } }))
        .filter(m => m.from.tab !== m.to.tab || m.from.group !== m.to.group);
      const orderChanges = [];
      for (const t of TAB_ORDER) for (const g of groups(t)) {
        // 이 묶음에 원래 있던 기본 카드들만 비교한다. 다른 묶음에서 새로 옮긴 카드·내가 추가한 카드는 도착 묶음의 순서 변경으로 세지 않는다.
        const now = urlsOf(t, g);
        const isBaseResident = u => { const b = byUrl.get(u); return Boolean(b) && b.탭 === t && b.묶음 === g; };
        // ‘원래 있던 카드’는 지금도 이 묶음에 남아 있는 기본 카드만 센다(다른 묶음으로 옮겨 간 카드는 빼야 순서 변경으로 잘못 세지 않는다).
        const nowResidents = now.filter(isBaseResident), wasResidents = membersOf(t, g).filter(isBaseResident);
        if (nowResidents.join("\n") !== wasResidents.join("\n")) orderChanges.push({ tab: t, group: g, order: now.map(u => ({ name: findOf(u).이름, url: u })) });
      }
      const items = TAB_ORDER.flatMap(t => groups(t).flatMap(g => urlsOf(t, g).map((u, i) => ({ tab: t, group: g, order: i + 1, icon: iconOf(u), name: findOf(u).이름, url: u, ...(byUrl.has(u) ? {} : { custom: true }) }))));
      // 내가 추가한 카드: links.js에 옮겨 적을 때 쓰는 최종 값(지금 넣어 둔 탭·묶음·이름·설명·아이콘·주소).
      const customItems = draft.customItems.map(c => { const p = placeOf(c.주소); return { tab: p.tab, group: p.group, name: c.이름, desc: c.설명, icon: iconOf(c.주소), url: c.주소 }; });
      const customOf = t => draft.customGroups.filter(g => g.tab === t).map(g => g.name);
      const groupOrderChangedTabs = TAB_ORDER.filter(t => groups(t).join("\n") !== [...baseGroupsOf[t], ...customOf(t)].join("\n"));
      // 📦 보관함으로 숨긴 카드 주소. links.js에 숨김: true로 영구 반영할 때 쓴다.
      // links.js에 이미 숨김: true · 보관: true · 탭: "보관"으로 적힌 정적 보관 항목은 바꾼 것이 아니므로 뺀다.
      const archived = base.filter(x => localArchived.has(x.주소) && !isStaticArchived(x)).map(x => x.주소);
      const changeCount = customItems.length + customGroups.length + iconChanges.length + moves.length + orderChanges.length + groupOrderChangedTabs.length + archived.length;
      return {
        generator: "행복해지리 허브 ?edit=1 편집 모드",
        exportedAt: new Date().toISOString(),
        draftKey: DRAFT_KEY,
        changeCount,
        customItems,
        customGroups,
        groupOrder,
        groupOrderChangedTabs,
        iconChanges,
        moves,
        orderChanges,
        archived,
        items
      };
    };

    document.body.classList.add("hg-edit");

    // 위쪽: 새 묶음 추가 막대 + ‘+ 카드 추가’(방법 A: 이 브라우저의 편집 초안에 바로 저장)
    const addTab = el("select", { class: "hg-addtab", "aria-label": "새 묶음을 만들 탭" }, ...TAB_ORDER.map(t => el("option", { value: t }, t)));
    const addName = el("input", { type: "text", class: "hg-addname", placeholder: "새 묶음 이름 (예: 2027 프로젝트)", "aria-label": "새 묶음 이름", autocomplete: "off" });
    const addBtn = el("button", { type: "button", class: "hg-addbtn" }, "+ 새 묶음 추가");
    const addMsg = el("p", { class: "hg-msg", role: "status", "aria-live": "polite" });

    // ‘+ 카드 추가’ 단추와 펼침 폼(편집 모드에서만 보인다)
    const cardToggle = el("button", { type: "button", class: "hg-addcardbtn", "aria-expanded": "false", "aria-controls": "hg-cardform" }, "+ 카드 추가");
    const cardName = el("input", { type: "text", class: "hg-cardname", id: "hg-cardname", maxlength: String(CARD_LIMITS.name), placeholder: "카드 이름 (예: 2027 프로젝트)", autocomplete: "off" });
    const cardUrl = el("input", { type: "text", class: "hg-cardurl", id: "hg-cardurl", inputmode: "url", maxlength: String(CARD_LIMITS.url), placeholder: "https://… 또는 새-폴더/", autocomplete: "off", spellcheck: "false" });
    const cardDesc = el("input", { type: "text", class: "hg-carddesc", id: "hg-carddesc", maxlength: String(CARD_LIMITS.desc), placeholder: "무엇을 하는 자료인지 한 줄", autocomplete: "off" });
    const cardIcon = el("input", { type: "text", class: "hg-cardicon", id: "hg-cardicon", maxlength: "12", placeholder: "🧭", autocomplete: "off", "aria-label": "아이콘(이모지, 선택)" });
    const cardGroup = el("select", { class: "hg-cardgroup", id: "hg-cardgroup", "aria-label": "넣을 묶음" });
    const cardFormTitle = el("h3", { class: "hg-cardform-title", id: "hg-cardform-title" }, "새 카드 추가");
    const cardSubmit = el("button", { type: "submit", class: "hg-addbtn hg-cardsubmit" }, "추가");
    const cardCancel = el("button", { type: "button", class: "hg-cardcancel" }, "닫기");
    const cardMsg = el("p", { class: "hg-msg hg-cardmsg", role: "status", "aria-live": "polite" });
    const cardForm = el("form", { class: "hg-cardform", id: "hg-cardform", "aria-labelledby": "hg-cardform-title" },
      cardFormTitle,
      el("div", { class: "hg-fields" },
        el("label", { class: "hg-field" }, el("span", {}, "이름 *"), cardName),
        el("label", { class: "hg-field" }, el("span", {}, "주소 *"), cardUrl),
        el("label", { class: "hg-field hg-field-wide" }, el("span", {}, "설명 *"), cardDesc),
        el("label", { class: "hg-field hg-field-icon" }, el("span", {}, "아이콘 (선택)"), cardIcon),
        el("label", { class: "hg-field hg-field-group" }, el("span", {}, "넣을 묶음 *"), cardGroup)),
      cardMsg,
      el("div", { class: "hg-cardactions" }, cardSubmit, cardCancel));
    cardForm.hidden = true;

    const addBar = el("section", { class: "hg-addgroup w", "aria-label": "편집 도구" },
      el("p", { class: "hg-banner" }, "✏️ ", el("b", {}, "편집 모드"), " — 아이콘·순서·묶음을 실제 허브 화면에서 바꿉니다. 바뀐 내용은 이 브라우저에만 임시 저장되고, 아래 ", el("b", {}, "📋 변경안 복사"), "로 보낸 JSON을 채팅에 붙여 주세요."),
      el("div", { class: "hg-addrow" }, addTab, addName, addBtn), addMsg,
      el("div", { class: "hg-cardrow" }, cardToggle,
        el("span", { class: "hg-cardlead" }, "새 카드를 골라 이 브라우저에 바로 저장합니다. 주소는 https:// · http:// 또는 저장소 안 상대주소만.")),
      cardForm);
    document.querySelector(".bar").after(addBar);
    const submitAdd = () => {
      const r = addCustomGroup(addTab.value, addName.value);
      addMsg.textContent = r.msg;
      addMsg.classList.toggle("hg-ok", r.ok); addMsg.classList.toggle("hg-err", !r.ok);
      if (r.ok) {
        addName.value = "";
        // 카드 추가 폼을 펼쳐 둔 채 새 묶음을 만들었으면 그 묶음도 바로 고를 수 있게 목록을 다시 채운다.
        if (!cardForm.hidden) { const keep = cardGroup.value; fillCardGroups(); if ([...cardGroup.options].some(o => o.value === keep)) cardGroup.value = keep; }
      }
    };
    addBtn.addEventListener("click", submitAdd);
    addName.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); submitAdd(); } });

    // --- ‘+ 카드 추가’: 추가·수정·삭제 (localStorage의 편집 초안에 바로 저장) ---
    let editingCardUrl = null;
    let lastCardGroup = "";
    const setCardMsg = (text, ok) => {
      cardMsg.textContent = text || "";
      cardMsg.classList.toggle("hg-ok", Boolean(text) && ok === true);
      cardMsg.classList.toggle("hg-err", Boolean(text) && ok === false);
    };
    const fillCardGroups = (selTab, selGroup) => {
      cardGroup.replaceChildren(...TAB_ORDER.map(tab => el("optgroup", { label: tab },
        ...groups(tab).map(g => el("option", { value: keyOf(tab, g) }, g)))));
      const gs = selTab ? groups(selTab) : [];
      if (selTab && selGroup && gs.includes(selGroup)) { cardGroup.value = keyOf(selTab, selGroup); return; }
      const cur = current();
      if (cur && TAB_ORDER.includes(cur.탭)) {
        const g = cur.sub && groups(cur.탭).includes(cur.sub.이름) ? cur.sub.이름 : groups(cur.탭)[0];
        if (g) { cardGroup.value = keyOf(cur.탭, g); return; }
      }
      // 전체 화면처럼 고른 탭이 없을 때는 직전에 고른 묶음을 기억한다.
      const cut = lastCardGroup.indexOf("||");
      if (cut > 0) {
        const lt = lastCardGroup.slice(0, cut), lg = lastCardGroup.slice(cut + 2);
        if (groups(lt).includes(lg)) { cardGroup.value = lastCardGroup; return; }
      }
      for (const tab of TAB_ORDER) { const g = groups(tab)[0]; if (g) { cardGroup.value = keyOf(tab, g); return; } }
    };
    const closeCardForm = () => {
      if (cardGroup.value) lastCardGroup = cardGroup.value;
      cardForm.hidden = true;
      cardToggle.setAttribute("aria-expanded", "false");
      editingCardUrl = null;
      setCardMsg("");
    };
    const openCardForm = url => {
      const c = url ? customOf(url) : null;
      if (url && !c) return;
      editingCardUrl = c ? url : null;
      if (c) {
        const p = placeOf(url);
        cardFormTitle.textContent = "카드 수정";
        cardSubmit.textContent = "수정 저장";
        cardName.value = c.이름; cardUrl.value = c.주소; cardDesc.value = c.설명; cardIcon.value = c.그림;
        fillCardGroups(p.tab, p.group);
      } else {
        cardFormTitle.textContent = "새 카드 추가";
        cardSubmit.textContent = "추가";
        cardName.value = ""; cardUrl.value = ""; cardDesc.value = ""; cardIcon.value = "";
        fillCardGroups();
      }
      setCardMsg("");
      cardForm.hidden = false;
      cardToggle.setAttribute("aria-expanded", "true");
      cardForm.scrollIntoView({ block: "nearest" });
      cardName.focus();
    };
    const deleteCustom = url => {
      const i = draft.customItems.findIndex(c => c.주소 === url);
      if (i < 0) return false;
      draft.customItems.splice(i, 1);
      delete draft.moves[url]; delete draft.iconChanges[url];
      for (const k of Object.keys(draft.order)) if (Array.isArray(draft.order[k])) draft.order[k] = draft.order[k].filter(u => u !== url);
      if (favorites.delete(url)) writeSet(FAV_KEY, favorites);
      if (localArchived.delete(url)) writeSet(ARCHIVE_KEY, localArchived);
      if (editingCardUrl === url) closeCardForm();
      save();
      return true;
    };
    const updateCustom = (oldUrl, next) => {
      const c = customOf(oldUrl);
      if (!c) return { ok: false, msg: "고칠 카드를 찾지 못했어요." };
      const name = cleanText(next.이름, CARD_LIMITS.name), desc = cleanText(next.설명, CARD_LIMITS.desc);
      if (!name) return { ok: false, msg: "카드 이름을 적어 주세요." };
      const check = checkCardUrl(next.주소);
      if (!check.ok) return { ok: false, msg: check.msg };
      if (!desc) return { ok: false, msg: "카드를 설명하는 한 줄을 적어 주세요." };
      const cut = String(next.groupKey || "").indexOf("||");
      const tab = cut < 0 ? "" : next.groupKey.slice(0, cut), group = cut < 0 ? "" : next.groupKey.slice(cut + 2);
      if (!TAB_ORDER.includes(tab) || !group || !groups(tab).includes(group)) return { ok: false, msg: "카드를 넣을 탭과 묶음을 골라 주세요." };
      const newUrl = check.url;
      if (newUrl !== oldUrl) {
        if (byUrl.has(newUrl) || draft.customItems.some(x => x !== c && x.주소 === newUrl)) return { ok: false, msg: "같은 주소의 카드가 이미 있어요." };
        for (const k of Object.keys(draft.order)) if (Array.isArray(draft.order[k])) draft.order[k] = draft.order[k].map(u => u === oldUrl ? newUrl : u);
        const oldIcon = ownOf(draft.iconChanges, oldUrl);
        if (oldIcon) { draft.iconChanges[newUrl] = oldIcon; delete draft.iconChanges[oldUrl]; }
        delete draft.moves[oldUrl];
        if (favorites.has(oldUrl)) { favorites.delete(oldUrl); favorites.add(newUrl); writeSet(FAV_KEY, favorites); }
        if (localArchived.has(oldUrl)) { localArchived.delete(oldUrl); localArchived.add(newUrl); writeSet(ARCHIVE_KEY, localArchived); }
        if (editingCardUrl === oldUrl) editingCardUrl = newUrl;
        c.주소 = newUrl;
      }
      c.이름 = name; c.설명 = desc; c.그림 = cleanIcon(next.그림);
      if (c.탭 !== tab || c.묶음 !== group) placeItem(c.주소, tab, group, null, true);
      save();
      return { ok: true };
    };
    const submitCard = e => {
      if (e) e.preventDefault();
      const name = cleanText(cardName.value, CARD_LIMITS.name), desc = cleanText(cardDesc.value, CARD_LIMITS.desc);
      if (!name) { setCardMsg("카드 이름을 적어 주세요.", false); cardName.focus(); return; }
      const check = checkCardUrl(cardUrl.value);
      if (!check.ok) { setCardMsg(check.msg, false); cardUrl.focus(); return; }
      if (!desc) { setCardMsg("카드를 설명하는 한 줄을 적어 주세요.", false); cardDesc.focus(); return; }
      const val = String(cardGroup.value || ""), cut = val.indexOf("||");
      const tab = cut < 0 ? "" : val.slice(0, cut), group = cut < 0 ? "" : val.slice(cut + 2);
      if (!TAB_ORDER.includes(tab) || !group || !groups(tab).includes(group)) { setCardMsg("카드를 넣을 탭과 묶음을 골라 주세요.", false); cardGroup.focus(); return; }
      const icon = cleanIcon(cardIcon.value);
      if (editingCardUrl) {
        const r = updateCustom(editingCardUrl, { 이름: name, 설명: desc, 주소: check.url, 그림: icon, groupKey: val });
        if (!r.ok) { setCardMsg(r.msg, false); return; }
        closeCardForm();
        toast("✎ ‘" + name + "’ 수정했어요");
        render();
        return;
      }
      const url = check.url;
      if (findOf(url)) {
        setCardMsg((byUrl.has(url) ? "이미 허브에 있는 자료" : "이미 내가 추가한 카드") + "와 주소가 같아요. 다른 주소면 추가할 수 있어요.", false);
        cardUrl.focus(); return;
      }
      if (draft.customItems.length >= CARD_LIMITS.items) {
        setCardMsg(`내가 추가한 카드는 최대 ${CARD_LIMITS.items}개까지 저장할 수 있어요. 하나 지우고 다시 추가해 주세요.`, false);
        cardName.focus(); return;
      }
      draft.customItems.push({ 주소: url, 이름: name, 설명: desc, 그림: icon, 탭: tab, 묶음: group });
      draft.order[keyOf(tab, group)] = urlsOf(tab, group);
      save();
      cardName.value = ""; cardUrl.value = ""; cardDesc.value = ""; cardIcon.value = "";
      fillCardGroups(tab, group);
      setCardMsg(`‘${name}’ 카드를 ‘${tab} › ${group}’에 추가했어요. 이 브라우저에 바로 저장됐어요.`, true);
      toast("➕ ‘" + name + "’ 추가했어요");
      render();
      cardName.focus();
    };
    cardToggle.addEventListener("click", () => { if (cardForm.hidden) openCardForm(null); else { closeCardForm(); cardToggle.focus(); } });
    cardCancel.addEventListener("click", () => { closeCardForm(); cardToggle.focus(); });
    cardForm.addEventListener("submit", submitCard);

    // 아래쪽: 고정 막대 (변경 수 · 변경안 복사 · JSON 저장 · 되돌리기)
    const countEl = el("span", { class: "hg-count" });
    const copyBtn = el("button", { type: "button", class: "hg-copy" }, "📋 변경안 복사");
    const saveBtn = el("button", { type: "button", class: "hg-save" }, "💾 JSON 저장");
    const resetBtn = el("button", { type: "button", class: "hg-reset" }, "↩ 되돌리기");
    const barMsg = el("p", { class: "hg-barmsg", role: "status", "aria-live": "polite" });
    const editbar = el("div", { class: "hg-editbar", role: "region", "aria-label": "편집 내보내기" },
      countEl, el("span", { class: "hg-actions" }, copyBtn, saveBtn, resetBtn), barMsg);
    document.body.append(editbar);

    const showJson = text => {
      const ta = el("textarea", { readonly: true, "aria-label": "변경안 JSON", spellcheck: "false" });
      ta.value = text;
      const close = el("button", { type: "button", class: "hg-dlgclose" }, "닫기");
      const dlg = el("dialog", { class: "hg-json", "aria-label": "변경안 JSON" },
        el("h2", {}, "변경안 JSON"), el("p", {}, "클립보드에 바로 넣지 못했습니다. 아래 글을 모두 골라 복사(Ctrl+C)해 채팅에 붙여 주세요."), ta, close);
      close.addEventListener("click", () => dlg.close());
      dlg.addEventListener("close", () => dlg.remove());
      dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
      document.body.append(dlg);
      dlg.showModal(); ta.focus(); ta.select();
    };
    const flash = (btn, text) => {
      if (!btn.dataset.label) btn.dataset.label = btn.textContent;
      btn.textContent = text;
      clearTimeout(btn._t); btn._t = setTimeout(() => { btn.textContent = btn.dataset.label; }, 2200);
    };
    copyBtn.addEventListener("click", async () => {
      const text = JSON.stringify(payload(), null, 2);
      try {
        if (!navigator.clipboard || !navigator.clipboard.writeText) throw new Error("no clipboard");
        await navigator.clipboard.writeText(text);
        flash(copyBtn, "✅ 복사됨!");
        barMsg.textContent = `변경 ${payload().changeCount}건을 JSON으로 복사했습니다. 채팅에 붙여 넣어 주세요.`;
      } catch {
        barMsg.textContent = "클립보드에 바로 넣지 못해 JSON 창을 열었습니다. 글을 모두 골라 복사해 주세요.";
        showJson(text);
      }
    });
    saveBtn.addEventListener("click", () => {
      const text = JSON.stringify(payload(), null, 2);
      const d = new Date(), pad = n => String(n).padStart(2, "0");
      const name = `happygeo-hub-edit-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.json`;
      const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
      const a = el("a", { href: url, download: name }); document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      barMsg.textContent = `${name} 파일로 내려받았습니다.`;
    });
    // 되돌리기: 두 번 눌러야 지워진다.
    let resetTimer = 0;
    resetBtn.addEventListener("click", () => {
      if (!resetTimer) {
        resetBtn.textContent = "⚠️ 정말 되돌릴까요? 한 번 더";
        resetBtn.classList.add("hg-armed");
        resetTimer = setTimeout(() => { resetTimer = 0; resetBtn.textContent = "↩ 되돌리기"; resetBtn.classList.remove("hg-armed"); }, 4000);
        return;
      }
      clearTimeout(resetTimer); resetTimer = 0;
      resetBtn.textContent = "↩ 되돌리기"; resetBtn.classList.remove("hg-armed");
      const customUrls = draft.customItems.map(c => c.주소);
      try { localStorage.removeItem(DRAFT_KEY); } catch {}
      draft = emptyDraft();
      // 보관함에 숨긴 카드·내가 추가한 카드의 즐겨찾기도 함께 비운다. 그래야 ‘처음 상태로 되돌렸습니다’ 뒤 변경 수가 0건이 된다.
      const hadArchived = localArchived.size > 0;
      if (hadArchived) { localArchived = new Set(); writeSet(ARCHIVE_KEY, localArchived); }
      let hadCustomFav = false;
      for (const u of customUrls) if (favorites.delete(u)) hadCustomFav = true;
      if (hadCustomFav) writeSet(FAV_KEY, favorites);
      closeCardForm();
      publishCustom();
      addMsg.textContent = "";
      barMsg.textContent = hadArchived ? "임시 저장과 보관함을 지우고 처음 상태로 되돌렸습니다." : "임시 저장을 지우고 처음 상태로 되돌렸습니다.";
      render();
    });

    // 편집 중에는 카드·행·최근 업데이트 링크로 이동하지 않게 막는다(분류 탭·세부분류 칩은 그대로 동작).
    $("list").addEventListener("click", e => {
      const a = e.target.closest("a");
      if (!a || a.closest(".hg-ctl")) return;
      if (a.closest("article.card, ul.rows > li, .found .cards, .news a, .sheet a")) {
        e.preventDefault();
        if (a.closest(".news, .sheet")) e.stopPropagation();
      }
    }, true);

    const updateBar = () => countEl.replaceChildren("변경 ", el("b", {}, String(payload().changeCount)), "건");
    const afterRender = () => {
      const listEl = $("list");
      const view = document.body.dataset.view;
      // 제작 연대기(#timeline)는 날짜별 보기라 카드 편집 줄을 붙이지 않는다.
      if (view !== "timeline") {
        for (const box of listEl.querySelectorAll("[data-hg-url]")) decorateItem(box, box.dataset.hgUrl);
      }
      const secs = [...listEl.querySelectorAll("section[data-hg-group]")];
      const shown = {};
      for (const s of secs) shown[s.dataset.hgTab] = (shown[s.dataset.hgTab] || 0) + 1;
      const canReorderAll = view !== "search";
      for (const s of secs) {
        const tab = s.dataset.hgTab, group = s.dataset.hgGroup;
        decorateGroup(s, tab, group, canReorderAll && shown[tab] === groups(tab).length);
      }
      // 상단 분류 칩(#peaks)의 자료 수를 지금 편집 중인 탭별 카드 수로 맞춘다(보관한 자료는 빼고).
      updatePeaks();
      updateBar();
    };

    return { groups, itemsForTab, items, afterRender };
  }
})();
