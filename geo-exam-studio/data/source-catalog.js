import { examples } from "./examples.js";
import { subjects, standards } from "./standards.js";
import { population, credit } from "./sample-items.js";
import { $, opt, esc, parse, table } from "../modules/core.js";
import { useData } from "../modules/grapher.js";
// 지표명, 단위, 추천 주제 인덱스, 공식 코드 또는 검색어
const groups = [
  [
    "World Bank",
    "data.worldbank.org",
    "CC BY 4.0 · 제3자 예외 확인",
    [
      ["총인구", "명", 4, "SP.POP.TOTL"],
      ["도시 인구 비율", "%", 14, "SP.URB.TOTL.IN.ZS"],
      ["인구 증가율", "연 %", 4, "SP.POP.GROW"],
      ["합계 출산율", "명/여성", 4, "SP.DYN.TFRT.IN"],
      ["기대 수명", "년", 1, "SP.DYN.LE00.IN"],
      ["국내 총생산", "현재 US$", 10, "NY.GDP.MKTP.CD"],
      ["1인당 GDP", "현재 US$", 1, "NY.GDP.PCAP.CD"],
      ["산림 면적 비율", "%", 2, "AG.LND.FRST.ZS"],
      ["전력 접근 인구 비율", "%", 11, "EG.ELC.ACCS.ZS"],
      ["순이동", "명", 9, "SM.POP.NETM"],
    ],
  ],
  [
    "KOSIS",
    "kosis.kr",
    "KOGL · 통계표별 유형 확인",
    [
      ["주민등록인구", "명", 4],
      ["고령인구비율", "%", 4],
      ["인구밀도", "명/km²", 6],
      ["전입자수", "명", 4],
      ["지역내총생산", "백만 원", 7],
      ["사업체수", "개", 7],
      ["통근·통학 인구", "명", 12],
      ["주택보급률", "%", 14],
    ],
  ],
  [
    "IMF",
    "www.imf.org/en/Publications/WEO/weo-database",
    "IMF 이용약관 확인",
    [
      ["실질 GDP 증가율", "%", 10, "NGDP_RPCH"],
      ["실업률", "%", 1, "LUR"],
      ["경상수지/GDP", "%", 10, "BCA_NGDPD"],
      ["연평균 물가 상승률", "%", 1, "PCPIPCH"],
    ],
  ],
  [
    "FAO",
    "www.fao.org/faostat/en/",
    "CC BY 4.0 · 자료별 확인",
    [
      ["경지 면적", "ha", 2, "Arable land"],
      ["쌀 생산량", "t", 8, "Rice production"],
      ["밀 수확 면적", "ha", 8, "Wheat area harvested"],
      ["소 사육 두수", "두", 2, "Cattle stocks"],
      ["식이 에너지 공급량", "kcal/인/일", 1, "Dietary energy supply"],
    ],
  ],
  [
    "WHO",
    "www.who.int/data/gho",
    "CC BY-NC-SA 3.0 IGO 등 개별 확인",
    [
      ["건강 기대 수명", "년", 1, "HALE"],
      ["영아 사망률", "출생 천 명당", 4, "Infant mortality rate"],
      ["의사 밀도", "1만 명당", 15, "Medical doctors"],
      ["도시 초미세 먼지 농도", "μg/m³", 13, "PM2.5"],
    ],
  ],
  [
    "OWID",
    "ourworldindata.org",
    "자체 자료 CC BY · 원출처 조건 확인",
    [
      ["1인당 이산화 탄소 배출량", "t/인", 2, "CO2 per capita"],
      ["재생 에너지 발전 비율", "%", 11, "Renewable electricity"],
      ["저탄소 발전 비율", "%", 11, "Low-carbon electricity"],
      ["1인당 에너지 소비", "kWh/인", 11, "Energy per capita"],
    ],
  ],
  [
    "Energy Institute",
    "www.energyinst.org/statistical-review",
    "Statistical Review 해당 판 이용 조건 확인",
    [
      ["석탄 소비량", "EJ", 11, "Coal consumption"],
      ["천연가스 생산량", "십억 m³", 11, "Gas production"],
      ["발전량", "TWh", 11, "Electricity generation"],
      ["원유 매장량", "십억 배럴", 11, "Oil reserves"],
    ],
  ],
  [
    "WMO",
    "wmo.int",
    "WMO 자료 정책 · 제공 기관 확인",
    [
      ["월평균 기온", "℃", 8, "Mean temperature"],
      ["월강수량", "mm", 8, "Total precipitation"],
      ["일조 시간", "시간", 8, "Sunshine duration"],
      ["평균 풍속", "m/s", 8, "Wind speed"],
    ],
  ],
];
export const indicators = groups.flatMap(([source, url, license, items]) =>
  items.map(([name, unit, i, key = name]) => ({
    source,
    url:
      "https://" + url + (source === "World Bank" ? "/indicator/" + key : ""),
    name,
    key,
    unit,
    license,
    ...standards[i],
  })),
);
export function catalog(app) {
  app.work.innerHTML = `<div class="card"><b>통계 표 변환</b><div class="row" id="examples">${examples.map((x) => `<button>${x.label} 채우기</button>`).join("")}</div><small>시도는 월말 주민등록인구, 세계는 연앙인구입니다. 기준이 서로 다릅니다.</small><p id="sampleSource"></p>　<small>첫 행은 제목, 첫 열은 구분입니다. 숫자의 천 단위 쉼표는 제거하세요.</small><textarea id="raw" aria-label="통계 표">${population}</textarea><input id="credit" aria-label="출처" value="${credit}"><div class="row"><button id="send">그래프로 보내기</button><button id="attach">표로 문항에 삽입</button><button id="html">표 HTML 복사</button></div><div id="result"></div></div>
<div class="grid"><select id="provider" aria-label="출처 필터"><option value="">모든 출처</option>${opt(groups.map((g) => g[0]))}</select><select id="course" aria-label="과목 필터"><option value="">모든 과목</option>${opt(subjects)}</select><input id="query" placeholder="지표명 · 코드 · 주제 검색"></div>
<p id="found"></p><div class="catalog"></div>`;
  async function copy(str) {
    try {
      await navigator.clipboard.writeText(str);
      app.toast("복사했습니다.");
    } catch {
      prompt("복사할 내용", str);
    }
  }
  function render() {
    const list = indicators.filter(
      (r) =>
        (!$("#provider").value || $("#provider").value === r.source) &&
        (!$("#course").value || $("#course").value === r.subject) &&
        Object.values(r)
          .join(" ")
          .toLowerCase()
          .includes($("#query").value.toLowerCase()),
    );
    $("#found").textContent =
      list.length +
      "개 지표 · 목록 기준 2026-12-29 · 통계 기준연도와 이용 조건은 원표에서 확인하세요.";
    $(".catalog").innerHTML = list
      .map(
        (r) =>
          `<div class="card"><a href="${r.url}" target="_blank" rel="noreferrer">${r.source} ↗</a><h3>${r.name} · ${r.unit}</h3>${r.key}<p>${r.subject} / ${r.topic}</p><small>${r.license}</small><button>출처 복사</button></div>`,
      )
      .join("");
    $(".catalog")
      .querySelectorAll("button")
      .forEach(
        (b, i) =>
          (b.onclick = () => {
            const r = list[i];
            $("#credit").value = `${r.source}, ${r.name} (${r.key}, ${r.unit})`;
            copy("출처: " + $("#credit").value);
          }),
      );
  }
  for (const id of ["provider", "course", "query"])
    $("#" + id).oninput = render;
  const raw = $("#raw"),
    src = $("#credit");
  function preview() {
    let ok = false;
    try {
      const rows = parse(raw.value);
      if (rows.length < 2 || rows.some((r) => r.length !== rows[0].length))
        throw Error("행과 열을 확인하세요.");
      $("#result").innerHTML = table(rows);
      ok = true;
    } catch (e) {
      $("#result").textContent = e.message;
    }
    for (const id of ["send", "attach", "html"]) $("#" + id).disabled = !ok;
  }
  raw.oninput = () => {
    if (src.value === credit || examples.some((x) => x.source === src.value))
      src.value = "";
    $("#sampleSource").textContent = "";
    preview();
  };
  $("#examples")
    .querySelectorAll("button")
    .forEach(
      (b, i) =>
        (b.onclick = () => {
          const ex = examples[i];
          raw.value = ex.data;
          src.value = ex.source;
          $("#sampleSource").textContent = ex.source;
          preview();
        }),
    );
  $("#send").onclick = () => {
    useData(raw.value, src.value);
    app.go(2);
  };
  $("#attach").onclick = () =>
    app.insert({ material: raw.value, media: "표", source: src.value });
  $("#html").onclick = () =>
    copy(
      $("#result").innerHTML.replace(
        "<table>",
        '<table border="1" style="color:black;background:white;border-collapse:collapse">',
      ),
    );
  preview();
  render();
}
