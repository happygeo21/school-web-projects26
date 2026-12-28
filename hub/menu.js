/*
  각 앱에 붙이는 "다른 자료" 메뉴. 앱 HTML의 </body> 앞에 한 줄만 넣습니다.
    <script src="../hub/menu.js" defer></script>
  화면 전체가 지도인 앱에는 data-place="edge" 를 더합니다. 단추가 화면 가장자리의 세로 탭으로 바뀝니다.
  목록은 links.js에서 메뉴: true 인 자료를 읽습니다. 인쇄할 때와 다른 페이지 안에 끼워 넣었을 때는 나오지 않습니다.
*/
(() => {
  const me = document.currentScript;
  if (!me || window.top !== window) return;
  const root = new URL("../", me.src);
  const slides = me.dataset.place === "slides";
  const edge = me.dataset.place === "edge";

  const start = () => {
    const data = window.HAPPYGEO;
    if (!data || document.querySelector("happygeo-menu")) return;
    const host = document.createElement("happygeo-menu"), box = host.attachShadow({ mode: "open" });
    const el = (tag, text, props = {}) => { const n = document.createElement(tag); if (text) n.textContent = text; for (const k in props) n.setAttribute(k, props[k]); return n; };
    const style = el("style", `
      :host{all:initial;color-scheme:light}
      *{box-sizing:border-box}
      .open{position:fixed;left:max(10px,env(safe-area-inset-left));bottom:calc(10px + env(safe-area-inset-bottom));z-index:2147483000;min-height:44px;padding:0 14px;border:1px solid #fff;border-radius:22px;background:#6d222a;color:#fff;font:600 14px/1 system-ui,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;cursor:pointer}
      dialog{width:min(420px,calc(100vw - 20px));max-height:min(620px,calc(100dvh - 20px));margin:auto auto 10px 10px;padding:0;border:0;border-radius:14px;background:#fff;color:#22191c;font:16px/1.5 system-ui,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;overflow:auto;overscroll-behavior:contain;word-break:keep-all}
      .edge.open{left:0;bottom:auto;top:46%;min-height:96px;width:28px;padding:0;border-left:0;border-radius:0 10px 10px 0;writing-mode:vertical-rl;letter-spacing:.06em}
      .edge.open::after{content:"";position:absolute;inset:-4px -16px -4px 0}
      @media (min-width:760px){.edge.open{left:auto;right:0;top:19%;border:1px solid #fff;border-right:0;border-radius:10px 0 0 10px}.edge.open::after{inset:0}.edge~dialog{margin:auto 10px auto auto}}
      dialog::backdrop{background:rgba(20,10,14,.45)}
      .head{position:sticky;top:0;display:flex;align-items:center;gap:8px;padding:10px 10px 10px 18px;background:#fff;border-bottom:1px solid #e3dcde}
      .head a{font-size:19px;font-weight:700;color:#8d1730;text-decoration:none;margin-right:auto}
      button.close{min-width:44px;min-height:44px;border:0;border-radius:10px;background:#f3eef0;color:#22191c;font:inherit;font-size:14px;cursor:pointer}
      .in{padding:4px 18px 16px}
      h2{margin:14px 0 2px;font-size:15px}
      ul{list-style:none;margin:0;padding:0}
      li a{display:block;padding:9px 0;border-bottom:1px solid #eee7e9;color:inherit;text-decoration:none}
      li a:hover{text-decoration:underline;text-underline-offset:3px}
      li a[aria-current]{font-weight:700;color:#8d1730}
      dialog{background:#fcfbf8;color:#30251f}
      .intro{padding:16px 0;border-bottom:1px solid #d8cabb;font:700 20px/1.5 Batang,serif;color:#6d222a}
      li a{min-height:44px}
      .all{display:block;margin-top:16px;padding:11px;border-radius:10px;background:#8d1730;color:#fff;text-align:center;text-decoration:none;font-weight:600}
      :focus-visible{outline:3px solid #1769c2;outline-offset:2px}
      @media print{:host,.open,dialog{display:none!important}}`);
    const open = el("button", "다른 자료", { type: "button", class: edge ? "open edge" : "open", "aria-haspopup": "dialog" });
    const dialog = el("dialog", "", { "aria-label": data.이름 + " 다른 자료" });
    const head = el("div", "", { class: "head" }), body = el("div", "", { class: "in" });
    const close = el("button", "닫기", { type: "button", class: "close" });
    head.append(el("a", data.이름, { href: root.href }), close);
    const here = location.pathname.replace(/index\.html$/, "");
    const isHere = x => new URL(x.주소, root).pathname.replace(/index\.html$/, "") === here;
    const current = data.자료.find(x => isHere(x) || x.더보기?.some(isHere));
    const sections = [];
    if (current?.활동) {
      body.append(el("div", current.한줄, {class:"intro"}));
      if (slides) sections.push([current.묶음 + " · 차시 이동", current.더보기]);
      sections.push([current.활동 + " · 함께 볼 자료", data.자료.filter(x => x !== current && x.활동 === current.활동)]);
    }
    for (const tab of new Set(data.자료.map(x => x.탭))) {
      sections.push([tab, data.자료.filter(x => x.탭 === tab && x.메뉴 && (!current?.활동 || x.활동 !== current.활동))]);
    }
    for (const [tab, items] of sections) {
      if (!items.length) continue;
      const ul = el("ul");
      for (const x of items) {
        const url = new URL(x.주소, root), a = el("a", x.이름, { href: url.href });
        if (url.origin !== root.origin) { a.target = "_blank"; a.rel = "noopener noreferrer"; a.textContent += " ↗"; }
        else if (url.pathname.replace(/index\.html$/, "") === here) a.setAttribute("aria-current", "page");
        const li = el("li"); li.append(a); ul.append(li);
      }
      body.append(el("h2", tab), ul);
    }
    body.append(el("a", "전체 보기", { class: "all", href: root.href }));
    dialog.append(head, body);
    const trigger = slides ? document.querySelector("#num") : open;
    if (!trigger) return;
    if (slides) {
      trigger.setAttribute("role", "button");
      trigger.setAttribute("aria-haspopup", "dialog");
      trigger.setAttribute("aria-label", "차시 목록 열기");
      trigger.title = "차시 목록 열기";
      trigger.tabIndex = 0;
      trigger.style.cursor = "pointer";
      trigger.style.textDecoration = "underline dotted";
      trigger.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); trigger.click(); }
      });
    }
    trigger.addEventListener("click", e => {
      e.stopPropagation();
      dialog.showModal();
      if (slides) body.querySelector("[aria-current]")?.scrollIntoView({block:"center"});
    });
    close.addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", e => { if (e.target === dialog) dialog.close(); });
    // 앱의 단축키가 메뉴 안의 키 입력에 반응하지 않게 한다.
    for (const type of ["keydown", "keyup", "keypress"]) host.addEventListener(type, e => e.stopPropagation());
    box.append(style, ...(slides ? [] : [open]), dialog);
    const badge = me.dataset.place === "inline" && document.querySelector(".badge");
    if (badge) {
      open.style.cssText = "position:static;margin-inline-start:8px;min-height:44px";
      badge.after(host);
    } else document.body.append(host);
  };

  if (window.HAPPYGEO) return start();
  const s = document.createElement("script");
  s.src = new URL("hub/links.js", root).href; s.onload = start;
  document.head.append(s);
})();
