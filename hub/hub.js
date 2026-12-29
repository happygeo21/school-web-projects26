/* 허브 첫 화면. 자료 내용은 links.js에서만 고칩니다. */
(() => {
  const data = window.HAPPYGEO;
  const TABS = [
    { 탭: "전체", id: "all", css: "" },
    { 탭: "AI", id: "ai", css: "ai" },
    { 탭: "교과", id: "subject", css: "subject" },
    { 탭: "담임", id: "homeroom", css: "homeroom" },
    { 탭: "업무", id: "work", css: "work" },
    { 탭: "트렌드", id: "trend", css: "trend" }
  ];
  const TIMELINE = { 탭: "제작 연대기", id: "timeline", css: "made" };
  // 교과 탭 안의 네 가지 세부분류. 이름은 links.js의 교과 카드 묶음(묶음)과 글자까지 같아야 한다.
  const SUBJECT_TAB = "교과";
  const SUBJECT_SUBS = [
    { id: "wcgeo", 이름: "세계시민과 지리", 그림: "🌏" },
    { id: "isoc", 이름: "통합사회", 그림: "⚖️" },
    { id: "hjgeo", 이름: "한국지리탐구(도시의 미래 탐구)", 그림: "🏙️" },
    { id: "geo", 이름: "지리 관련", 그림: "🧭" }
  ];
  const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];
  const $ = id => document.getElementById(id);
  const list = $("list"), q = $("q");
  const cssOf = tab => TABS.find(t => t.탭 === tab).css;
  const subjectSubs = () => SUBJECT_SUBS.filter(s => data.자료.some(x => x.탭 === SUBJECT_TAB && x.묶음 === s.이름));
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

  const isOut = url => /^https?:/.test(url);
  const link = (item, ...kids) => el("a", { href: item.주소, ...(isOut(item.주소) ? { target: "_blank", rel: "noopener noreferrer" } : {}) },
    ...kids, isOut(item.주소) && el("span", { class: "sr" }, " (새 창)"));
  const maker = item => item.탭 === "AI" ? item.원작자 : "원작자 " + item.원작자;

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
    for (const x of data.자료) {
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

  const row = (item, n) => el("li", {}, link(item, picture(item, n),
    el("span", {}, el("span", { class: "t" }, item.이름, isFresh(item) && freshTag()),
      item.원작자 ? el("small", { class: "maker" }, maker(item)) : updated(item) && el("small", {}, ...updated(item)))));

  const card = (item, n, words) => {
    let subs = item.더보기 || [], open = false;
    if (words && item.펼침제목) {
      const hit = subs.filter(s => words.every(w => s.이름.toLowerCase().includes(w)));
      if (hit.length) { subs = hit; open = true; }
    }
    const more = !subs.length ? null : item.펼침제목
      ? el("details", { class: "more", open }, el("summary", {}, open ? `찾은 자료 ${subs.length}개` : item.펼침제목),
          el("ol", {}, ...subs.map(s => el("li", {}, link(s, s.이름)))))
      : el("div", { class: "more" }, ...subs.map(s => link(s, s.이름)));
    return el("article", { class: "card " + cssOf(item.탭) }, picture(item, n, true),
      el("div", {},
        el("h3", {}, link(item, item.이름, isFresh(item) && freshTag(), isOut(item.주소) && el("span", { class: "out", "aria-hidden": "true" }, "↗"))),
        el("p", {}, item.설명),
        el("p", { class: "by" },
          item.원작자 ? el("span", { class: "maker" }, maker(item)) : el("b", {}, "직접 만든 자료"),
          updated(item) && el("span", { class: "when" }, ...updated(item)),
          item.원작자 && isDate(item.확인일) && el("span", { class: "when" }, "주소 확인 ", time(item.확인일)))),
      more);
  };

  // 전체 화면에서는 탭마다 묶음 제목과 자료를 함께 표시한다. 묶음이 하나뿐이면 제목을 줄인다.
  const groupRows = items => {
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
  const recent = () => data.자료.filter(x => !x.원작자 && isDate(x.업데이트))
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

  const overview = () => el("div", { class: "home" },
    newsSheet(),
    el("div", { class: "regions" }, ...TABS.slice(1).map(t => {
      const items = data.자료.filter(x => x.탭 === t.탭);
      if (!items.length) return null;
      return el("section", { class: "region " + t.css },
        el("h2", {}, el("a", { href: "#" + t.id }, t.탭), el("a", { class: "go", href: "#" + t.id, "aria-label": t.탭 + " 자세히 보기" }, "자세히 보기")),
        groupRows(items));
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
          cards.length ? el("div", { class: "cards" }, ...cards.map(x => card(x, data.자료.indexOf(x)))) : null);
      }));
  };

  const detail = t => {
    if (t === TIMELINE) return [timelineView()];
    const all = data.자료.filter(x => x.탭 === t.탭);
    const isSubject = t.탭 === SUBJECT_TAB, sub = t.sub;
    const groups = sub ? [sub.이름] : [...new Set(all.map(x => x.묶음))];
    return [
      isSubject && subnav(all, sub ? sub.id : ""),
      ...groups.map(g => {
        const gItems = all.filter(x => x.묶음 === g);
        if (!gItems.length) return null;
        return el("section", { class: "group" }, el("h2", {}, g),
          el("div", { class: "cards" }, ...gItems.map(x => card(x, all.indexOf(x)))));
      })
    ].filter(Boolean);
  };

  const search = text => {
    const words = text.toLowerCase().split(/\s+/).filter(Boolean);
    const hits = data.자료.flatMap((x, i) => {
      const own = [x.탭, x.묶음, x.이름, x.설명, x.검색어 || "", x.원작자 || "직접 만든 자료"].join(" ").toLowerCase();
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
  function render() {
    const text = q.value.trim(), t = current();
    const tabId = t.sub ? "subject" : t.id;
    document.body.dataset.view = text ? "search" : tabId;
    document.title = text ? `${t.탭} · ${data.이름}` : t.sub ? `${t.sub.이름} · ${data.이름}` : t.id === "all" ? data.이름 : `${t.탭} · ${data.이름}`;
    for (const a of $("tabs").children) a.toggleAttribute("aria-current", !text && a.hash === "#" + tabId);
    for (const a of $("tabs").children) if (a.hasAttribute("aria-current")) a.setAttribute("aria-current", "page");
    list.replaceChildren(...(text ? search(text) : t.id === "all" ? [overview()] : detail(t)));
  }

  // 제목 글자별 풍경(span)을 유지하기 위해 site-name 텍스트는 index.html의 것을 쓴다.
  $("site-intro").textContent = data.소개;
  $("tabs").append(...TABS.map(t => el("a", { href: "#" + t.id, class: t.css }, t.탭)));
  $("peaks").append(...TABS.slice(1).map(t => el("a", { href: "#" + t.id, class: t.css }, t.탭,
    el("small", {}, data.자료.filter(x => x.탭 === t.탭).length + "개"))));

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
  addEventListener("hashchange", () => {
    if (location.hash === "#list") return;
    q.value = ""; render(); scrollTo(0, 0);
  });
  q.addEventListener("input", render);
  render();

  // 그림 모음에 없는 이모지는 기기의 이모지로 보여 준다.
  fetch("hub/icons.svg").then(r => r.ok ? r.text() : "").then(s => {
    known = new Set([...s.matchAll(/<symbol id="([^"]+)"/g)].map(m => m[1]));
    if (data.자료.some(x => !known.has(iconId(x.그림 || "🧭")))) render();
  }).catch(() => {});
})();
