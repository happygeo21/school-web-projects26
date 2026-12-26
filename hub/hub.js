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
  const MADE = { 탭: "클로드·듀엣이 만든 새 자료", id: "claude", css: "made" };
  const made = data.자료.filter(x => x.제작);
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

  const row = (item, n) => el("li", {}, link(item, picture(item, n),
    el("span", {}, el("span", { class: "t" }, item.이름), item.원작자 && el("small", {}, maker(item)),
      item.제작 && el("small", { class: "tag" }, item.제작))));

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
        item.제작 && el("p", { class: "tag" }, item.제작),
        el("p", {}, item.설명),
        el("p", { class: "by" }, item.원작자 ? maker(item) : "직접 만든 자료")),
      more);
  };

  const madeLink = () => made.length > 0 && el("a", { class: "made-link", href: "#" + MADE.id },
    el("b", {}, MADE.탭), el("span", {}, `${made.length}개 모아보기`));

  const overview = () => el("div", { class: "map-key" }, madeLink(), ...TABS.slice(1).map(t => {
    const items = data.자료.filter(x => x.탭 === t.탭);
    return el("section", { class: "region " + t.css },
      el("h2", {}, el("a", { href: "#" + t.id }, t.탭), el("a", { class: "go", href: "#" + t.id, "aria-label": t.탭 + " 자세히 보기" }, "자세히 보기")),
      el("ul", { class: "rows" }, ...items.map(row)));
  }));

  const detail = t => {
    const isMade = t === MADE, items = isMade ? made : data.자료.filter(x => x.탭 === t.탭);
    const by = isMade ? "탭" : "묶음", groups = [...new Set(items.map(x => x[by]))];
    return groups.map(g => el("section", { class: "group" }, el("h2", {}, isMade ? `클로드·듀엣 제작 · ${g}` : g),
      el("div", { class: "cards" }, ...items.filter(x => x[by] === g).map(x => card(x, items.indexOf(x))))));
  };

  const search = text => {
    const words = text.toLowerCase().split(/\s+/).filter(Boolean);
    const hits = data.자료.filter(x => {
      const own = [x.탭, x.묶음, x.이름, x.설명, x.원작자 || "직접 만든 자료", x.제작 || ""].join(" ").toLowerCase();
      return words.every(w => own.includes(w)) || (x.더보기 || []).some(s => words.every(w => s.이름.toLowerCase().includes(w)));
    });
    if (hits.length) return [el("section", { class: "found" }, el("h2", { role: "status" }, `‘${text}’ 자료 ${hits.length}개`),
      el("div", { class: "cards", style: "margin-top:16px" }, ...hits.map((x, i) => card(x, i, words))))];
    const clear = el("button", { type: "button" }, "검색어 지우기");
    clear.addEventListener("click", () => { q.value = ""; render(); q.focus(); });
    return [el("div", { class: "none" }, el("p", { role: "status" }, `‘${text}’에 맞는 자료가 없습니다. 낱말을 줄여서 찾아보세요.`), clear)];
  };

  const current = () => [...TABS, MADE].find(t => "#" + t.id === location.hash) || TABS[0];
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
