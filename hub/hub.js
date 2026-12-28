/* 허브 첫 화면. 자료 내용은 links.js에서만 고칩니다. */
(() => {
  const data = window.HAPPYGEO;
  const TABS = [
    { 탭: "전체", id: "all", css: "" },
    { 탭: "교과", id: "subject", css: "subject" },
    { 탭: "담임", id: "homeroom", css: "homeroom" },
    { 탭: "업무", id: "work", css: "work" },
    { 탭: "AI", id: "ai", css: "ai" }
  ];
  const TIMELINE = { 탭: "자료 연대기", id: "timeline", css: "made" };
  const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];
  const $ = id => document.getElementById(id);
  const list = $("list"), q = $("q");
  const cssOf = tab => TABS.find(t => t.탭 === tab).css;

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
    if (cls === "ct") s.setAttribute("preserveAspectRatio", "xMidYMid slice");
    u.setAttribute("href", "hub/icons.svg#" + ref); s.append(u); return s;
  };

  let known = new Set();
  const iconId = emoji => "i-" + [...emoji].map(c => c.codePointAt(0).toString(16)).filter(c => c !== "fe0f").join("-");
  const crops = ["90 40 260 130", "360 90 260 130", "560 20 260 130", "200 110 260 130", "10 100 260 130"];
  // 자세히 카드의 배경: 섬 지도에서 서로 다른 자리를 잘라 쓴다.
  const spots = ["42% 34%", "66% 62%", "89% 30%", "30% 78%", "53% 20%", "77% 50%", "35% 52%", "60% 84%", "95% 88%"];
  const picture = (item, n, big) => {
    const id = iconId(item.그림 || "🧭");
    return el("span", { class: "pic", "aria-hidden": "true", style: big && "--at:" + spots[n % spots.length] },
      !big && svgUse("ct", crops[n % crops.length], "patch"),
      !known.size || known.has(id) ? svgUse("em", "0 0 32 32", id) : el("b", {}, item.그림));
  };

  const isOut = url => /^https?:/.test(url);
  const link = (item, ...kids) => el("a", { href: item.주소, ...(isOut(item.주소) ? { target: "_blank", rel: "noopener noreferrer" } : {}) },
    ...kids, isOut(item.주소) && el("span", { class: "sr" }, " (새 창)"));
  const maker = item => item.탭 === "AI" ? item.원작자 : "원작자 " + item.원작자;

  const hasOrigin = item => Boolean(item.제작일);
  const originText = item => isDate(item.제작일) ? item.제작일 : "";

  // 제작 연대기: 카드에 기록된 제작일(처음 만든 날)과 업데이트 날만 쓴다. 시각은 기록이 없어 지어내지 않는다.
  const isDate = s => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
  const dayOf = item => isDate(item.제작일) ? item.제작일 : "미확인";
  const dowOf = d => WEEKDAYS[new Date(d + "T00:00:00Z").getUTCDay()];
  const dated = data.자료.filter(hasOrigin);
  const events = () => {
    const out = [];
    for (const x of data.자료) {
      if (hasOrigin(x)) out.push({ date: dayOf(x), kind: "제작", item: x });
      if (isDate(x.업데이트)) out.push({ date: x.업데이트, kind: "업데이트", item: x });
    }
    return out;
  };
  // 날짜는 최신순(YYYY-MM-DD 문자열 비교), 날짜 미확인은 맨 아래. 같은 날 안에서는 자료 순서를 지킨다.
  const byDay = list => {
    const m = new Map();
    for (const e of list) { if (!m.has(e.date)) m.set(e.date, []); m.get(e.date).push(e); }
    return [...m].sort((a,b) => (a[0] === "미확인") - (b[0] === "미확인") || b[0].localeCompare(a[0]));
  };

  let activity = "";
  const activitiesIn = items => {
    const m = new Map();
    for (const x of items) if (x.활동) m.set(x.활동, (m.get(x.활동) || 0) + 1);
    return [...m];
  };
  const matchesActivity = item => !activity || (hasOrigin(item) && item.활동 === activity);
  const activityBar = items => {
    const choices = activitiesIn(items);
    if (!choices.length) return null;
    const chip = (label, value, n) => {
      const b = el("button", { type: "button", class: "chip", "data-activity": value, "aria-pressed": activity === value ? "true" : "false" },
        label, n != null && el("span", {}, String(n)));
      b.addEventListener("click", () => {
        activity = activity === value ? "" : value;
        render();
        const again = [...list.querySelectorAll(".chip")].find(c => c.dataset.activity === (activity || value));
        if (again) again.focus();
      });
      return b;
    };
    return el("div", { class: "toolbar", role: "group", "aria-label": "활동별 자료 찾기" },
      el("div", { class: "chips" }, chip("모두 보기", "", items.length), ...choices.map(([t, n]) => chip(t, t, n))));
  };

  const row = (item, n) => el("li", {}, link(item, picture(item, n),
    el("span", {}, el("span", { class: "t" }, item.이름), item.원작자 && el("small", {}, maker(item)),
      item.한줄 && el("small", { class: "origin" }, item.한줄))));

  const card = (item, n, words) => {
    let subs = item.더보기 || [], open = false;
    if (words && item.펼침제목) {
      const hit = subs.filter(s => words.every(w => s.이름.toLowerCase().includes(w)));
      if (hit.length) { subs = hit; open = true; }
    }
    const more = !subs.length ? null : item.펼침제목
      ? el("details", { class: "more", open }, el("summary", {}, open ? `찾은 차시 ${subs.length}개` : item.펼침제목),
          el("ol", {}, ...subs.map(s => el("li", {}, link(s, s.이름)))))
      : el("div", { class: "more" }, ...subs.map(s => link(s, s.이름)));
    return el("article", { class: "card " + cssOf(item.탭) }, picture(item, n, true),
      el("div", {},
        el("h3", {}, link(item, item.이름, isOut(item.주소) && el("span", { class: "out", "aria-hidden": "true" }, "↗"))),
        item.활동 && el("p", { class: "origin" }, item.활동),
        el("p", {}, item.설명),
        item.원작자 && el("p", { class: "by" }, maker(item))),
      more);
  };

  const timelineLink = () => dated.length > 0 && el("a", { class: "made-link", href: "#" + TIMELINE.id },
    el("b", {}, "자료 연대기"), el("span", {}, `${dated.length}개 카드 · 최신순`));

  const overview = () => {
    const shown = data.자료.filter(matchesActivity);
    return el("div", { class: "map-key" },
      el("div", { class: "top-links" }, el("h2", {}, "어떤 활동을 준비하세요?"), activityBar(data.자료),
        activity && el("p", { class: "filter-note", role: "status" }, `‘${activity}’ 자료 ${shown.length}개`)),
      activity ? el("div", { class: "cards selection" }, ...shown.map((item, i) => card(item, i))) : timelineLink(),
      ...(activity ? [] : TABS.slice(1)).map(t => {
        const items = shown.filter(x => x.탭 === t.탭);
        if (!items.length) return null;
        return el("section", { class: "region " + t.css },
          el("h2", {}, el("a", { href: "#" + t.id }, t.탭), el("a", { class: "go", href: "#" + t.id, "aria-label": t.탭 + " 자세히 보기" }, "자세히 보기")),
          el("ul", { class: "rows" }, ...items.map(row)));
      }));
  };

  const timelineView = () => {
    const items = dated.filter(matchesActivity);
    const days = byDay(events().filter(e => matchesActivity(e.item)));
    return el("div", { class: "tl" },
      el("h2", { class: "tl-title" }, "자료 연대기"),
      el("p", { class: "tl-note" }, "새로 만든 자료와 고친 자료를 최신순으로 모았습니다."),
      activityBar(dated),
      activity && el("p", { class: "filter-note", role: "status" }, `‘${activity}’ 자료 ${items.length}개`),
      ...days.map(([date, evs]) => {
        const cards = evs.filter(e => e.kind === "제작").map(e => e.item);
        const updates = evs.filter(e => e.kind === "업데이트");
        const count = [cards.length && `카드 ${cards.length}개`, updates.length && `업데이트 ${updates.length}건`].filter(Boolean).join(" · ");
        return el("section", { class: "group tl-day" },
          el("h2", { class: "tl-date" },
            el("time", date === "미확인" ? {} : { datetime: date }, date === "미확인" ? "날짜 미확인" : date),
            date !== "미확인" && el("small", {}, dowOf(date) + "요일"),
            el("span", { class: "tl-count" }, count)),
          ...updates.map(e => el("p", { class: "tl-up" },
            el("span", { class: "tl-kind" }, "업데이트"),
            el("a", { href: e.item.주소 }, e.item.이름),
            e.item.업데이트메모 ? ` — ${e.item.업데이트메모}` : "")),
          cards.length ? el("div", { class: "cards" }, ...cards.map(x => card(x, data.자료.indexOf(x)))) : null);
      }));
  };

  const detail = t => {
    if (t === TIMELINE) return [timelineView()];
    const all = data.자료.filter(x => x.탭 === t.탭);
    const bar = activityBar(all);
    const items = all.filter(matchesActivity);
    const groups = [...new Set(items.map(x => x.묶음))];
    return [
      bar && el("div", {}, bar),
      activity && el("p", { class: "filter-note", role: "status" }, `‘${activity}’ 자료 ${items.length}개`),
      ...groups.map(g => el("section", { class: "group" }, el("h2", {}, g),
        el("div", { class: "cards" }, ...items.filter(x => x.묶음 === g).map(x => card(x, items.indexOf(x))))))
    ].filter(Boolean);
  };

  const search = text => {
    const words = text.toLowerCase().split(/\s+/).filter(Boolean);
    const hits = data.자료.filter(x => {
      const own = [x.탭, x.묶음, x.이름, x.설명, x.원작자 || "직접 만든 자료", x.활동, x.한줄,
        hasOrigin(x) ? originText(x) : ""].join(" ").toLowerCase();
      return words.every(w => own.includes(w)) || (x.더보기 || []).some(s => words.every(w => s.이름.toLowerCase().includes(w)));
    });
    if (hits.length) return [el("section", { class: "found" }, el("h2", { role: "status" }, `‘${text}’ 자료 ${hits.length}개`),
      el("div", { class: "cards", style: "margin-top:16px" }, ...hits.map((x, i) => card(x, i, words))))];
    const clear = el("button", { type: "button" }, "검색어 지우기");
    clear.addEventListener("click", () => { q.value = ""; render(); q.focus(); });
    return [el("div", { class: "none" }, el("p", { role: "status" }, `‘${text}’에 맞는 자료가 없습니다. 낱말을 줄여서 찾아보세요.`), clear)];
  };

  const current = () => [...TABS, TIMELINE].find(t => "#" + t.id === location.hash) || TABS[0];
  function render() {
    const text = q.value.trim(), t = current();
    document.body.dataset.view = text ? "search" : t.id;
    document.title = t.id === "all" ? data.이름 : `${t.탭} · ${data.이름}`;
    for (const a of $("tabs").children) a.toggleAttribute("aria-current", !text && a.hash === "#" + t.id);
    for (const a of $("tabs").children) if (a.hasAttribute("aria-current")) a.setAttribute("aria-current", "page");
    list.replaceChildren(...(text ? search(text) : t.id === "all" ? [overview()] : detail(t)));
  }

  $("site-name").textContent = data.이름;
  $("site-intro").textContent = data.소개;
  $("tabs").append(...TABS.map(t => el("a", { href: "#" + t.id, class: t.css }, t.탭)));
  $("peaks").append(...TABS.slice(1).map(t => el("a", { href: "#" + t.id, class: t.css }, t.탭,
    el("small", {}, data.자료.filter(x => x.탭 === t.탭).length + "개"))));

  addEventListener("hashchange", () => {
    if (location.hash === "#list") return;
    q.value = ""; activity = ""; render(); scrollTo(0, 0);
  });
  document.querySelectorAll("#tabs a, #site-name, #peaks a").forEach(a => a.addEventListener("click", () => {
    if (a.hash === "#" + current().id) { q.value = ""; activity = ""; render(); }
  }));
  q.addEventListener("input", render);
  render();

  // 그림 모음에 없는 이모지는 기기의 이모지로 보여 준다.
  fetch("hub/icons.svg").then(r => r.ok ? r.text() : "").then(s => {
    known = new Set([...s.matchAll(/<symbol id="([^"]+)"/g)].map(m => m[1]));
    if (data.자료.some(x => !known.has(iconId(x.그림 || "🧭")))) render();
  }).catch(() => {});
})();
