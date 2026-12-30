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
  const edge = me.dataset.place === "edge";

  const start = () => {
    const data = window.HAPPYGEO;
    if (!data || document.querySelector("happygeo-menu")) return;
    const host = document.createElement("happygeo-menu"), box = host.attachShadow({ mode: "open" });
    const el = (tag, text, props = {}) => { const n = document.createElement(tag); if (text) n.textContent = text; for (const k in props) n.setAttribute(k, props[k]); return n; };
    const style = el("style", `
      :host{all:initial;color-scheme:light}
      *{box-sizing:border-box}
      .open{position:fixed;left:max(10px,env(safe-area-inset-left));bottom:calc(10px + env(safe-area-inset-bottom));z-index:2147483000;min-height:44px;padding:0 14px;border:1px solid #fff;border-radius:22px;background:#8d1730;color:#fff;font:600 14px/1 system-ui,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;cursor:pointer}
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
      .all{display:block;margin-top:16px;padding:11px;border-radius:10px;background:#8d1730;color:#fff;text-align:center;text-decoration:none;font-weight:600}
      :focus-visible{outline:3px solid #1769c2;outline-offset:2px}
      @media print{:host,.open,dialog{display:none!important}}`);
    const open = el("button", "다른 자료", { type: "button", class: edge ? "open edge" : "open", "aria-haspopup": "dialog" });
    const dialog = el("dialog", "", { "aria-label": data.이름 + " 다른 자료" });
    const head = el("div", "", { class: "head" }), body = el("div", "", { class: "in" });
    const close = el("button", "닫기", { type: "button", class: "close" });
    head.append(el("a", data.이름, { href: root.href }), close);
    const here = location.pathname.replace(/index\.html$/, "");
    // links.js에 숨김: true · 보관: true · 탭: "보관"으로 적어 보관함에 넣은 자료는 메뉴에 나오지 않는다.
    const isStaticArchived = x => x.숨김 === true || x.보관 === true || x.탭 === "보관";
    const pool = data.자료.filter(x => !isStaticArchived(x));
    for (const tab of [...new Set(pool.map(x => x.탭))]) {
      const items = pool.filter(x => x.탭 === tab && x.메뉴);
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
    open.addEventListener("click", () => dialog.showModal());
    close.addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", e => { if (e.target === dialog) dialog.close(); });
    // 앱의 단축키가 메뉴 안의 키 입력에 반응하지 않게 한다.
    for (const type of ["keydown", "keyup", "keypress"]) host.addEventListener(type, e => e.stopPropagation());
    box.append(style, open, dialog);
    document.body.append(host);
  };

  if (window.HAPPYGEO) return start();
  const s = document.createElement("script");
  s.src = new URL("hub/links.js", root).href; s.onload = start;
  document.head.append(s);
})();
