import { review, explanation } from "./review.js";
import { crc, zip, templateXML } from "./archive.js";
import { parse, nums } from "./core.js";
import { defaults, cover, heading, answers, info } from "./exam.js";

const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const ns = "http://www.hancom.co.kr/hwpml/2011/";
const namespaces = `xmlns:ha="${ns}app" xmlns:hp10="http://www.hancom.co.kr/hwpml/2016/paragraph" xmlns:hhs="${ns}history" xmlns:hm="${ns}master-page" xmlns:hpf="http://www.hancom.co.kr/schema/2011/hpf" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:opf="http://www.idpf.org/2007/opf/" xmlns:ooxmlchart="http://www.hancom.co.kr/hwpml/2016/ooxmlchart" xmlns:hwpunitchar="http://www.hancom.co.kr/hwpml/2016/HwpUnitChar" xmlns:epub="http://www.idpf.org/2007/ops" xmlns:config="urn:oasis:names:tc:opendocument:xmlns:config:1.0" xmlns:hp="${ns}paragraph" xmlns:hc="${ns}core" xmlns:hs="${ns}section" xmlns:hh="${ns}head"`;
const clean = (v) =>
  String(v ?? "")
    .replace(
      /[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu,
      "",
    )
    .replace(/[<>&"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const text = (s) =>
  `<hp:t>${clean(s).replace(/\r?\n/g, "<hp:lineBreak/>")}</hp:t>`;
const languages = [
  "hangul",
  "latin",
  "hanja",
  "japanese",
  "other",
  "symbol",
  "user",
];
const dimensions = { B4: [72852, 103180], A4: [59528, 84186] };
const margins = {
  left: 3900,
  right: 3900,
  top: 3400,
  bottom: 3400,
  header: 2600,
  footer: 1400,
  gutter: 0,
};
const attr = (fields) =>
  Object.entries(fields)
    .map(([k, v]) => `${k}="${clean(v)}"`)
    .join(" ");
function styles() {
  const family = languages
    .map(
      (l) =>
        `<hh:fontface lang="${l.toUpperCase()}" fontCnt="1"><hh:font id="0" face="함초롬바탕" type="TTF" isEmbedded="0"/></hh:fontface>`,
    )
    .join("");
  const border = (id, type) =>
    `<hh:borderFill id="${id}" threeD="0" shadow="0" centerLine="NONE" breakCellSeparateLine="0"><hh:slash type="NONE" Crooked="0" isCounter="0"/><hh:backSlash type="NONE" Crooked="0" isCounter="0"/>${["leftBorder", "rightBorder", "topBorder", "bottomBorder", "diagonal"].map((side) => `<hh:${side} type="${type}" width="0.12 mm" color="#000000"/>`).join("")}</hh:borderFill>`;
  const char = (id, size) =>
    `<hh:charPr id="${id}" height="${size}" textColor="#000000" shadeColor="none" useFontSpace="0" useKerning="0" symMark="NONE" borderFillIDRef="1">${Object.entries(
      { fontRef: 0, ratio: 100, spacing: 0, relSz: 100, offset: 0 },
    )
      .map(
        ([k, v]) =>
          `<hh:${k} ${languages.map((l) => l + '="' + v + '"').join(" ")}/>`,
      )
      .join(
        "",
      )}${id === 1 || id === 3 ? "<hh:bold/>" : ""}<hh:underline type="${id === 3 ? "BOTTOM" : "NONE"}" shape="SOLID" color="#000000"/><hh:strikeout shape="NONE" color="#000000"/><hh:outline type="NONE"/><hh:shadow type="NONE" color="#C0C0C0" offsetX="10" offsetY="10"/></hh:charPr>`;
  return (
    xml +
    `<hh:head ${namespaces} version="1.5" secCnt="1"><hh:beginNum page="1" footnote="1" endnote="1" pic="1" tbl="1" equation="1"/><hh:refList>
<hh:fontfaces itemCnt="7">${family}</hh:fontfaces><hh:borderFills itemCnt="2">${border(1, "NONE")}${border(2, "SOLID")}</hh:borderFills><hh:charProperties itemCnt="5">${char(0, 1000)}${char(1, 1050)}${char(2, 850)}${char(3, 1050)}${char(4, 750)}</hh:charProperties>
<hh:tabProperties itemCnt="1"><hh:tabPr id="0" autoTabLeft="0" autoTabRight="0"/></hh:tabProperties>
<hh:paraProperties itemCnt="1"><hh:paraPr id="0" tabPrIDRef="0" condense="0" fontLineHeight="0" snapToGrid="0" suppressLineNumbers="0" checked="0"><hh:align horizontal="LEFT" vertical="BASELINE"/><hh:heading type="NONE" idRef="0" level="0"/><hh:breakSetting breakLatinWord="KEEP_WORD" breakNonLatinWord="BREAK_WORD" widowOrphan="1" keepWithNext="0" keepLines="0" pageBreakBefore="0" lineWrap="BREAK"/><hh:autoSpacing eAsianEng="0" eAsianNum="0"/><hh:margin>${["intent", "left", "right", "prev", "next"].map((k) => `<hc:${k} value="0" unit="HWPUNIT"/>`).join("")}</hh:margin><hh:lineSpacing type="PERCENT" value="145" unit="HWPUNIT"/><hh:border borderFillIDRef="1" offsetLeft="0" offsetRight="0" offsetTop="0" offsetBottom="0" connect="0" ignoreMargin="0"/></hh:paraPr></hh:paraProperties>
<hh:styles itemCnt="1"><hh:style id="0" type="PARA" name="바탕글" engName="Normal" paraPrIDRef="0" charPrIDRef="0" nextStyleIDRef="0" langID="1042" lockForm="0"/></hh:styles></hh:refList><hh:compatibleDocument targetProgram="HWP201X"><hh:layoutCompatibility/></hh:compatibleDocument><hh:trackchangeConfig flags="0"/></hh:head>`
  );
}
function position(w, h) {
  return `<hp:sz width="${w}" widthRelTo="ABSOLUTE" height="${h}" heightRelTo="ABSOLUTE" protect="0"/><hp:pos treatAsChar="1" affectLSpacing="0" flowWithText="1" allowOverlap="0" holdAnchorAndSO="0" vertRelTo="PARA" horzRelTo="COLUMN" vertAlign="TOP" horzAlign="LEFT" vertOffset="0" horzOffset="0"/><hp:outMargin left="0" right="0" top="0" bottom="0"/>`;
}
const common =
  'textWrap="TOP_AND_BOTTOM" textFlow="BOTH_SIDES" lock="0" dropcapstyle="None"';
const sub = (s, w = 0) =>
  `<hp:subList id="0" textDirection="HORIZONTAL" lineWrap="BREAK" vertAlign="CENTER" linkListIDRef="0" linkListNextIDRef="0" textWidth="${w}" textHeight="0" hasTextRef="0" hasNumRef="0">${s}</hp:subList>`;
const number = (kind) =>
  `<hp:ctrl><hp:autoNum num="1" numType="${kind}"><hp:autoNumFormat type="DIGIT" userChar="" prefixChar="" suffixChar="" supscript="0"/></hp:autoNum></hp:ctrl>`;
function imageData(value) {
  const data = Uint8Array.from(atob(value.split(",")[1]), (s) =>
    s.charCodeAt(0),
  );
  const view = new DataView(data.buffer);
  if (
    view.getUint32(0) !== 0x89504e47 ||
    view.getUint32(4) !== 0x0d0a1a0a ||
    view.getUint32(12) !== 0x49484452
  )
    throw Error();
  const w = view.getUint32(16),
    h = view.getUint32(20);
  let idat = false;
  for (let at = 8; at < data.length;) {
    const end = at + 8 + view.getUint32(at),
      kind = view.getUint32(at + 4);
    if (view.getUint32(end) !== crc(data.subarray(at + 4, end))) throw Error();
    if (kind === 0x49444154) idat = true;
    if (kind === 0x49454e44 && idat && w && h && end + 4 === data.length)
      return { w, h, data };
    at = end + 4;
  }
  throw Error();
}
function picture(id, key, w, h) {
  const size = `width="${w}" height="${h}"`;
  return `<hp:pic id="${id}" zOrder="${id}" numberingType="PICTURE" ${common} href="" groupLevel="0" instid="${id}" reverse="0"><hp:offset x="0" y="0"/><hp:orgSz ${size}/><hp:curSz ${size}/><hp:flip horizontal="0" vertical="0"/><hp:rotationInfo angle="0" centerX="${w >> 1}" centerY="${h >> 1}" rotateimage="1"/><hp:renderingInfo>${["trans", "sca", "rot"].map((k) => `<hc:${k}Matrix e1="1" e2="0" e3="0" e4="0" e5="1" e6="0"/>`).join("")}</hp:renderingInfo><hp:imgRect><hc:pt0 x="0" y="0"/><hc:pt1 x="${w}" y="0"/><hc:pt2 x="${w}" y="${h}"/><hc:pt3 x="0" y="${h}"/></hp:imgRect><hp:imgClip left="0" right="${w}" top="0" bottom="${h}"/><hp:inMargin left="0" right="0" top="0" bottom="0"/><hp:imgDim dimwidth="${w}" dimheight="${h}"/><hc:img binaryItemIDRef="${key}" bright="0" contrast="0" effect="GRAY_SCALE" alpha="0"/><hp:effects/>${position(w, h)}<hp:shapeComment>문항 자료</hp:shapeComment></hp:pic>`;
}
// Read only page settings and simple header/table content. Never copy active controls,
// package paths, embedded files, comments or other paragraphs from the school file.
export async function readForm(file) {
  const { xml: source, sections } = await templateXML(file);
  const doc = new DOMParser().parseFromString(source, "application/xml");
  const all = (node, k) =>
    Array.from(node?.getElementsByTagNameNS(ns + "paragraph", k) || []);
  const one = (node, k) => all(node, k)[0];
  const page = one(doc, "pagePr"),
    col = one(doc, "colPr"),
    margin = one(page, "margin");
  if (!page || doc.querySelector("parsererror"))
    throw Error("용지 설정을 읽을 수 없습니다.");
  const int = (el, key, alt, max = 200000) => {
    const v = el?.getAttribute(key);
    return v && /^\d+$/.test(v) && +v <= max ? +v : alt;
  };
  const size = ["width", "height"].map((k) => int(page, k, 0));
  const m = Object.fromEntries(
    Object.entries(margins).map(([k, v]) => [k, int(margin, k, v, 40000)]),
  );
  if (
    size[0] - m.left - m.right - m.gutter < 24000 ||
    size[1] - m.top - m.bottom - m.header - m.footer < 30000
  )
    throw Error("용지 또는 여백 범위를 확인하세요.");
  const count = int(col, "colCount", 2, 8);
  const head = all(one(doc, "header"), "t")
    .map((t) => t.textContent)
    .join(" ")
    .replace(/\s*\(\s*\/\s*\)\s*$/, "")
    .trim()
    .slice(0, 240);
  const tables = all(doc, "tbl");
  const first = tables.find((node) => {
    for (let el = node.parentElement; el; el = el.parentElement)
      if (["header", "footer"].includes(el.localName)) return false;
    return true;
  });
  const tr = all(first, "tr");
  const widths = all(tr[0], "tc").map((c) => int(one(c, "cellSz"), "width", 1));
  const cells = tr.slice(0, 16).map((r) =>
    all(r, "tc").map((c) =>
      all(c, "t")
        .map((t) => t.textContent)
        .join(" "),
    ),
  );
  const complex =
    sections !== 1 ||
    count > 2 ||
    !count ||
    col?.getAttribute("sameSz") === "0" ||
    all(doc, "pic").length > 0 ||
    tables.length > 1 ||
    cells.flat().some((v) => v.length > 500) ||
    cells.length > 15 ||
    cells.some(
      (r) => !r.length || r.length > 8 || r.length !== cells[0].length,
    ) ||
    all(first, "cellSpan").some(
      (c) => int(c, "colSpan", 1) !== 1 || int(c, "rowSpan", 1) !== 1,
    );
  return {
    size,
    m,
    head,
    widths,
    cols: complex ? 2 : count,
    gap: complex ? 1600 : int(col, "sameGap", 1600, 5000),
    cells: complex ? [] : cells,
    complex,
    landscape:
      page.getAttribute("landscape") === "NARROWLY" ? "NARROWLY" : "WIDELY",
  };
}
export function hwpx(rows, options = {}, mode = 0, form = null) {
  const e = { ...defaults, ...options };
  const [pageWidth, pageHeight] = form?.size || dimensions[e.paper],
    m =
      form?.m ||
      (e.paper === "B4"
        ? {
            left: 4252,
            right: 4252,
            top: 3684,
            bottom: 3684,
            header: 3600,
            footer: 3600,
            gutter: 0,
          }
        : margins);
  const [w, h] =
    form?.landscape === "NARROWLY"
      ? [pageHeight, pageWidth]
      : [pageWidth, pageHeight];
  const cols = mode === 3 ? 1 : form?.cols || 2,
    gap = form?.gap ?? (e.paper === "B4" ? 1420 : 1600),
    total = w - m.left - m.right - m.gutter;
  const width = Math.floor((total - gap * (cols - 1)) / cols) - 150;
  const pictures = [];
  let id = 1;
  const p = (content, style = 0) =>
    `<hp:p id="${id++}" paraPrIDRef="0" styleIDRef="0" pageBreak="0" columnBreak="0" merged="0"><hp:run charPrIDRef="${style}">${content}</hp:run></hp:p>`;
  const para = (s, style) => p(text(s), style);
  function table(matrix, height = 1900, weights = []) {
    if (!matrix.length) return "";
    const n = Math.max(...matrix.map((r) => r.length)),
      cw = Math.floor(width / n);
    const sum = weights.reduce((a, b) => a + b, 0);
    const sizes =
      weights.length === n && weights.every((v) => (v / sum) * width > 1000)
        ? weights.map((v) => Math.floor((v / sum) * width))
        : Array(n).fill(cw);
    const compact = mode === 2;
    const cellMargins = compact
      ? 'left="65" right="65" top="100" bottom="100"'
      : 'left="240" right="240" top="150" bottom="150"';
    const lines = (v) => String(v ?? "").split(/\r?\n/);
    const heights = matrix.map((row) =>
      Math.max(
        height,
        ...row.map(
          (v, j) =>
            450 +
            (compact ? 1100 : 1300) *
              lines(v).reduce(
                (n, line) =>
                  n +
                  Math.max(
                    1,
                    Math.ceil(
                      Array.from(line).reduce(
                        (w, ch) =>
                          w +
                          (compact
                            ? ch.charCodeAt(0) < 128
                              ? 490
                              : 750
                            : 860),
                        0,
                      ) / Math.max(900, sizes[j] - (compact ? 130 : 480)),
                    ),
                  ),
                0,
              ),
        ),
      ),
    );
    // An inline table must fit a column even in editors that ignore pageBreak=CELL.
    const budget = (h - m.top - m.bottom - m.header - m.footer) * 0.66;
    if (matrix.length > 1 && heights.reduce((a, b) => a + b, 0) > budget) {
      const mid = Math.ceil(matrix.length / 2);
      return (
        table(matrix.slice(0, mid), height, weights) +
        table(matrix.slice(mid), height, weights)
      );
    }
    const body = matrix
      .map(
        (row, i) =>
          "<hp:tr>" +
          Array.from(
            { length: n },
            (_, j) =>
              `<hp:tc name="" header="0" hasMargin="0" protect="0" editable="0" dirty="0" borderFillIDRef="2">${sub(
                lines(row[j])
                  .map((line) => para(line, compact ? 4 : 2))
                  .join(""),
              )}<hp:cellAddr colAddr="${j}" rowAddr="${i}"/><hp:cellSpan colSpan="1" rowSpan="1"/><hp:cellSz width="${sizes[j]}" height="${heights[i]}"/><hp:cellMargin ${cellMargins}/></hp:tc>`,
          ).join("") +
          "</hp:tr>",
      )
      .join("");
    return p(
      `<hp:tbl id="${id}" zOrder="${id++}" numberingType="TABLE" ${common} pageBreak="CELL" repeatHeader="0" rowCnt="${matrix.length}" colCnt="${n}" cellSpacing="0" borderFillIDRef="2" noAdjust="0">${position(
        sizes.reduce((a, b) => a + b, 0),
        heights.reduce((a, b) => a + b, 0),
      )}<hp:inMargin ${cellMargins}/>${body}</hp:tbl>`,
    );
  }
  const header =
    text((form?.head || heading(e)) + "   (") +
    number("PAGE") +
    text("/") +
    number("TOTAL_PAGE") +
    text(")");
  const properties = `<hp:secPr id="0" textDirection="HORIZONTAL" spaceColumns="${gap}" tabStop="8000" tabStopVal="4000" tabStopUnit="HWPUNIT" outlineShapeIDRef="0" memoShapeIDRef="0" textVerticalWidthHead="0" masterPageCnt="0"><hp:grid lineGrid="0" charGrid="0" wonggojiFormat="0"/><hp:startNum pageStartsOn="BOTH" page="0" pic="0" tbl="0" equation="0"/><hp:visibility hideFirstHeader="0" hideFirstFooter="0" hideFirstMasterPage="0" border="SHOW_ALL" fill="SHOW_ALL" hideFirstPageNum="0" hideFirstEmptyLine="0" showLineNumber="0"/><hp:pagePr landscape="${form?.landscape || "WIDELY"}" width="${pageWidth}" height="${pageHeight}" gutterType="LEFT_ONLY"><hp:margin ${attr(m)}/></hp:pagePr></hp:secPr><hp:ctrl><hp:colPr id="0" type="NEWSPAPER" layout="LEFT" colCount="${cols}" sameSz="1" sameGap="${gap}">${cols === 2 ? '<hp:colLine type="SOLID" width="0.12 mm" color="#000000"/>' : ""}</hp:colPr></hp:ctrl><hp:ctrl><hp:header id="1" applyPageType="BOTH">${sub(p(header, 2), total)}</hp:header></hp:ctrl>`;
  let content = p(
    properties +
      text(
        [
          e.name,
          e.name + " · 정답 및 해설",
          e.name + " · 문항정보표",
          e.name + " · 검수 결과 및 판단 근거",
        ][mode],
      ),
    1,
  );
  if (mode === 0) {
    const fields = cover(e, rows);
    const sheet = form?.cells?.length
      ? form.cells.map((row) =>
          row.map((value, i) =>
            i === 1
              ? (fields.find((r) => r[0] === row[0])?.[1] ?? value)
              : value,
          ),
        )
      : fields;
    content += table(sheet, 1900, form?.cells?.length ? form.widths : [1, 3]);
  } else if (mode === 1) {
    const [head, ...records] = answers(rows);
    // Short numbered keys share a row. Written responses need the full column.
    const short = records.filter((_, i) => rows[i].type !== "서술형");
    const written = records.filter((_, i) => rows[i].type === "서술형");
    for (let i = 0; i < short.length; i += 5) {
      const group = short.slice(i, i + 5);
      content += table(
        head.map((h, j) => [h, ...group.map((r) => r[j])]),
        1750,
      );
    }
    if (written.length)
      content += table(
        [["번호", "서술형 모범 답안"], ...written],
        1800,
        [1, 5],
      );
    content += para("문항별 해설", 1);
  } else if (mode === 3) {
    const [head, ...records] = review(rows, e);
    for (let i = 0; i < records.length; i += 6)
      content += table([head, ...records.slice(i, i + 6)], 2100, [21, 14, 65]);
    content += para(
      "키워드 기반 검수입니다. 자료 이미지와 계산의 정확성은 직접 확인하세요.",
      2,
    );
  } else {
    content += para(
      "미입력 시간은 80초로 추정합니다. 쪽은 원안 기준이며 섞은 뒤에는 비워 둡니다.",
      2,
    );
    const [head, ...records] = info(rows);
    const refs = new Map();
    for (const row of records) {
      const code = row[3]?.match(/^\[[^\]]+\]/)?.[0];
      if (code && code !== "[확인 필요]") {
        refs.set(code, row[3]);
        row[3] = code;
      }
    }
    for (let i = 0; i < records.length; i += 6)
      content += table(
        [head, ...records.slice(i, i + 6)],
        1900,
        [6.5, 4.5, 10, 20, 11, 10, 6.5, 7, 11, 13.5],
      );
    if (refs.size)
      content +=
        para("성취기준 원문", 1) +
        [...refs.values()].map((s) => para(s, 2)).join("");
  }
  if (mode < 2)
    rows.forEach((q, i) => {
      if (mode === 1) {
        content += para(`${i + 1}. ${q.answer}　${explanation(q)}`);
        return;
      }
      const prompt = q.prompt
        .split(/(__.+?__|\*\*.+?\*\*)/g)
        .map((v, j) =>
          j % 2
            ? `</hp:run><hp:run charPrIDRef="3">${text(v.slice(2, -2))}</hp:run><hp:run charPrIDRef="1">`
            : text(v),
        )
        .join("");
      content += p(
        text(`${i + 1}. ${q.title ? q.title + " · " : ""}`) +
          prompt +
          text(` [${q.points}점]`),
        1,
      );
      if (q.material) {
        let data = [[q.material]];
        if (q.media === "표")
          try {
            data = parse(q.material);
          } catch {}
        content += table(data);
      }
      if (q.image)
        try {
          const img = imageData(q.image),
            ratio = Math.min(width / img.w, 32000 / img.h);
          const key = "BIN" + String(pictures.length + 1).padStart(4, "0");
          pictures.push([key, img.data]);
          content += p(
            picture(
              id++,
              key,
              Math.max(1, Math.floor(img.w * ratio)),
              Math.max(1, Math.floor(img.h * ratio)),
            ),
          );
        } catch {
          content += para("[이미지 삽입 실패 · 원본 PNG를 확인하세요.]");
        }
      if ((q.material || q.image) && q.source) content += para(q.source, 2);
      if (q.view) content += table([["〈보 기〉\n" + q.view]]);
      content +=
        q.type === "서술형"
          ? table([[" "]], [3000, 5000, 9000][e.answerSize ?? 1])
          : q.choices.map((v, j) => para(nums[j] + " " + v)).join("");
      content += para("", e.paper === "B4" ? 1 : 2);
    });
  const section = xml + `<hs:sec ${namespaces}>${content}</hs:sec>`;
  const manifest = pictures
    .map(
      ([key]) =>
        `<opf:item id="${key}" href="BinData/${key}.png" media-type="image/png" isEmbeded="1"/>`,
    )
    .join("");
  const hpf =
    xml +
    `<opf:package xmlns:opf="http://www.idpf.org/2007/opf/" version="" unique-identifier="" id=""><opf:metadata><opf:title>${clean(e.name)}</opf:title><opf:language>ko</opf:language></opf:metadata><opf:manifest><opf:item id="header" href="Contents/header.xml" media-type="application/xml"/>${manifest}<opf:item id="section0" href="Contents/section0.xml" media-type="application/xml"/><opf:item id="settings" href="settings.xml" media-type="application/xml"/></opf:manifest><opf:spine><opf:itemref idref="header" linear="yes"/><opf:itemref idref="section0" linear="yes"/></opf:spine></opf:package>`;
  return zip([
    ["mimetype", "application/hwp+zip"],
    [
      "version.xml",
      xml +
        `<hv:HCFVersion xmlns:hv="${ns}version" tagetApplication="WORDPROCESSOR" major="5" minor="1" micro="1" buildNumber="0" os="1" xmlVersion="1.5" application="Geo Exam Studio" appVersion="3.0"/>`,
    ],
    [
      "META-INF/container.xml",
      xml +
        '<ocf:container xmlns:ocf="urn:oasis:names:tc:opendocument:xmlns:container"><ocf:rootfiles><ocf:rootfile full-path="Contents/content.hpf" media-type="application/hwpml-package+xml"/><ocf:rootfile full-path="Preview/PrvText.txt" media-type="text/plain"/></ocf:rootfiles></ocf:container>',
    ],
    [
      "META-INF/manifest.xml",
      xml +
        '<odf:manifest xmlns:odf="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0"/>',
    ],
    [
      "Preview/PrvText.txt",
      [
        e.name,
        ...(mode === 3
          ? review(rows, e).map((r) => r.join(" "))
          : rows.map(
              (q, i) => `${i + 1}. ${mode === 0 ? q.prompt : q.answer}`,
            )),
      ].join("\r\n"),
    ],
    ["Contents/content.hpf", hpf],
    ["Contents/header.xml", styles()],
    ["Contents/section0.xml", section],
    [
      "settings.xml",
      xml +
        `<ha:HWPApplicationSetting xmlns:ha="${ns}app"><ha:CaretPosition listIDRef="0" paraIDRef="0" pos="0"/></ha:HWPApplicationSetting>`,
    ],
    ...pictures.map(([key, data]) => ["BinData/" + key + ".png", data]),
  ]);
}
