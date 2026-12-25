/* 문제 자료. 아래 대괄호 안은 순수 JSON이다. 형식은 README.md의 「문제 슬롯」을 따른다. */
/* 2번 문제(missing-unit)의 성취기준 12한탐01-02는 임시 매핑(교사 확정 전)이다. */
window.LEGEND_PROBLEMS = [
  {
    "id": "total-as-shade",
    "standard": "12한탐01-02",
    "title": "색으로 칠한 총인구",
    "concept": "총량은 도형의 크기로, 비율은 색 단계로 나타내는 것이 알맞다.",
    "term": "단계 구분도",
    "mapTitle": "지역별 총인구(색 단계로 표현)",
    "time": "2026년(가상)",
    "map": "<svg viewBox=\"0 0 346 246\" role=\"group\" aria-label=\"가상 지역 여섯 곳의 총인구 지도\"><g data-part=\"region-ga\" data-label=\"가 지역 5\"><path d=\"M20 20L70 24L120 10L116 70L130 128L74 134L12 118L26 70Z\" fill=\"#dcebf8\" stroke=\"#191919\" stroke-width=\"2\"/><text x=\"72\" y=\"64\" text-anchor=\"middle\" fill=\"#191919\" font-weight=\"700\"><tspan font-size=\"16\">가</tspan><tspan x=\"72\" dy=\"20\" font-size=\"18\">5</tspan></text></g><g data-part=\"region-na\" data-label=\"나 지역 20\"><path d=\"M120 10L176 8L230 24L238 68L222 112L178 110L130 128L116 70Z\" fill=\"#2f669f\" stroke=\"#191919\" stroke-width=\"2\"/><text x=\"176\" y=\"60\" text-anchor=\"middle\" fill=\"#fff\" font-weight=\"700\"><tspan font-size=\"16\">나</tspan><tspan x=\"176\" dy=\"20\" font-size=\"18\">20</tspan></text></g><g data-part=\"region-da\" data-label=\"다 지역 40\"><path d=\"M230 24L284 28L330 16L322 70L334 124L280 128L222 112L238 68Z\" fill=\"#9cc3e6\" stroke=\"#191919\" stroke-width=\"2\"/><text x=\"282\" y=\"68\" text-anchor=\"middle\" fill=\"#191919\" font-weight=\"700\"><tspan font-size=\"16\">다</tspan><tspan x=\"282\" dy=\"20\" font-size=\"18\">40</tspan></text></g><g data-part=\"region-ra\" data-label=\"라 지역 8\"><path d=\"M12 118L74 134L130 128L134 180L118 232L72 220L24 226L8 172Z\" fill=\"#123f7d\" stroke=\"#191919\" stroke-width=\"2\"/><text x=\"72\" y=\"172\" text-anchor=\"middle\" fill=\"#fff\" font-weight=\"700\"><tspan font-size=\"16\">라</tspan><tspan x=\"72\" dy=\"20\" font-size=\"18\">8</tspan></text></g><g data-part=\"region-ma\" data-label=\"마 지역 60\"><path d=\"M130 128L178 110L222 112L218 166L236 222L178 238L118 232L134 180Z\" fill=\"#123f7d\" stroke=\"#191919\" stroke-width=\"2\"/><text x=\"176\" y=\"166\" text-anchor=\"middle\" fill=\"#fff\" font-weight=\"700\"><tspan font-size=\"16\">마</tspan><tspan x=\"176\" dy=\"20\" font-size=\"18\">60</tspan></text></g><g data-part=\"region-ba\" data-label=\"바 지역 35\"><path d=\"M222 112L280 128L334 124L340 178L326 230L284 218L236 222L218 166Z\" fill=\"#9cc3e6\" stroke=\"#191919\" stroke-width=\"2\"/><text x=\"282\" y=\"170\" text-anchor=\"middle\" fill=\"#191919\" font-weight=\"700\"><tspan font-size=\"16\">바</tspan><tspan x=\"282\" dy=\"20\" font-size=\"18\">35</tspan></text></g></svg>",
    "facts": [
      {
        "id": "source",
        "label": "자료",
        "text": "가상 수치(단순화 모형)"
      }
    ],
    "legend": {
      "title": "총인구",
      "unit": "만 명",
      "classes": [
        {
          "label": "10 미만",
          "color": "#dcebf8"
        },
        {
          "label": "30 이상 ~ 50 미만",
          "color": "#9cc3e6"
        },
        {
          "label": "10 이상 ~ 30 미만",
          "color": "#2f669f"
        },
        {
          "label": "50 이상",
          "color": "#123f7d"
        }
      ]
    },
    "errors": [
      {
        "id": "e1",
        "type": "표현 방법",
        "hotspot": [
          "map-title",
          "legend-title"
        ],
        "label": "총량(절대값)을 색 단계로 칠했다",
        "why": "총인구는 총량이라 원 같은 도형의 크기로 나타내는 것이 알맞다. 색 단계로 칠하면 면적이 넓은 지역이 더 많아 보인다.",
        "wrong": [
          "총인구는 지도로 나타낼 수 없는 자료다.",
          "색의 가짓수가 적어서 총인구를 나타낼 수 없다."
        ]
      },
      {
        "id": "e2",
        "type": "범례 순서",
        "hotspot": [
          "class-1",
          "class-2"
        ],
        "label": "범례의 구간 순서가 뒤바뀌었다",
        "why": "색이 진해질수록 값도 커져야 하는데 ‘30 이상 ~ 50 미만’과 ‘10 이상 ~ 30 미만’의 자리가 바뀌었다.",
        "wrong": [
          "모든 구간의 간격은 반드시 똑같아야 한다.",
          "인구가 많을수록 색을 연하게 칠해야 한다."
        ]
      },
      {
        "id": "e3",
        "type": "색칠",
        "hotspot": [
          "region-ra"
        ],
        "label": "라 지역의 색이 범례와 다르다",
        "why": "라 지역은 8만 명이므로 ‘10 미만’의 가장 연한 색이어야 하는데 가장 진한 색으로 칠했다.",
        "wrong": [
          "라 지역은 면적이 좁아서 진하게 칠하면 안 된다.",
          "라 지역은 이웃한 가 지역과 색이 반드시 같아야 한다."
        ]
      }
    ],
    "trap": {
      "statement": "총인구는 단계 구분도로 나타내는 것이 가장 알맞다.",
      "answer": false,
      "why": "단계 구분도는 인구 밀도·고령화율 같은 비율 자료에 알맞다. 총인구 같은 총량은 도형 표현도가 알맞다."
    }
  },
  {
    "id": "missing-unit",
    "standard": "12한탐01-02",
    "standardNote": "임시 매핑·교사 확정 전",
    "title": "숫자만 남은 지도",
    "concept": "단위와 시점이 없으면 같은 숫자도 뜻을 정할 수 없다.",
    "term": "인구 밀도",
    "mapTitle": "지역별 인구 밀도",
    "time": "",
    "map": "<svg viewBox=\"0 0 346 246\" role=\"group\" aria-label=\"가상 지역 다섯 곳의 인구 밀도 지도\"><g data-part=\"region-ga\" data-label=\"가 지역 300\"><path d=\"M20 20L70 24L120 10L116 70L130 128L74 134L12 118L26 70Z\" fill=\"#2f669f\" stroke=\"#191919\" stroke-width=\"2\"/><text x=\"72\" y=\"64\" text-anchor=\"middle\" fill=\"#fff\" font-weight=\"700\"><tspan font-size=\"16\">가</tspan><tspan x=\"72\" dy=\"20\" font-size=\"18\">300</tspan></text></g><g data-part=\"region-na\" data-label=\"나 지역 120\"><path d=\"M120 10L176 8L230 24L284 28L330 16L322 70L334 124L280 128L222 112L178 110L130 128L116 70Z\" fill=\"#9cc3e6\" stroke=\"#191919\" stroke-width=\"2\"/><text x=\"230\" y=\"64\" text-anchor=\"middle\" fill=\"#191919\" font-weight=\"700\"><tspan font-size=\"16\">나</tspan><tspan x=\"230\" dy=\"20\" font-size=\"18\">120</tspan></text></g><g data-part=\"region-da\" data-label=\"다 지역 80\"><path d=\"M12 118L74 134L130 128L134 180L118 232L72 220L24 226L8 172Z\" fill=\"#dcebf8\" stroke=\"#191919\" stroke-width=\"2\"/><text x=\"72\" y=\"172\" text-anchor=\"middle\" fill=\"#191919\" font-weight=\"700\"><tspan font-size=\"16\">다</tspan><tspan x=\"72\" dy=\"20\" font-size=\"18\">80</tspan></text></g><g data-part=\"region-ra\" data-label=\"라 지역 450\"><path d=\"M130 128L178 110L222 112L218 166L236 222L178 238L118 232L134 180Z\" fill=\"#123f7d\" stroke=\"#191919\" stroke-width=\"2\"/><text x=\"176\" y=\"166\" text-anchor=\"middle\" fill=\"#fff\" font-weight=\"700\"><tspan font-size=\"16\">라</tspan><tspan x=\"176\" dy=\"20\" font-size=\"18\">450</tspan></text></g><g data-part=\"region-ma\" data-label=\"마 지역 210\"><path d=\"M222 112L280 128L334 124L340 178L326 230L284 218L236 222L218 166Z\" fill=\"#2f669f\" stroke=\"#191919\" stroke-width=\"2\"/><text x=\"282\" y=\"170\" text-anchor=\"middle\" fill=\"#fff\" font-weight=\"700\"><tspan font-size=\"16\">마</tspan><tspan x=\"282\" dy=\"20\" font-size=\"18\">210</tspan></text></g></svg>",
    "facts": [
      {
        "id": "formula",
        "label": "계산식",
        "text": "인구 밀도 = 인구 ÷ 면적"
      },
      {
        "id": "example",
        "label": "가 지역 계산",
        "text": "30,000 ÷ 100 = 300"
      },
      {
        "id": "source",
        "label": "자료",
        "text": "가상 수치(단순화 모형)"
      }
    ],
    "legend": {
      "title": "인구 밀도",
      "unit": "",
      "classes": [
        {
          "label": "100 미만",
          "color": "#dcebf8"
        },
        {
          "label": "100 이상 ~ 200 미만",
          "color": "#9cc3e6"
        },
        {
          "label": "200 이상 ~ 400 미만",
          "color": "#2f669f"
        },
        {
          "label": "400 이상",
          "color": "#123f7d"
        }
      ]
    },
    "errors": [
      {
        "id": "e1",
        "type": "범례 단위",
        "hotspot": [
          "legend-unit"
        ],
        "label": "범례에 단위가 없다",
        "why": "인구 밀도는 1km²에 사는 사람 수이므로 ‘명/km²’를 적어야 한다.",
        "wrong": [
          "인구 밀도의 단위인 ‘%’를 적어야 한다.",
          "인구 밀도의 단위인 ‘km²’를 적어야 한다."
        ]
      },
      {
        "id": "e2",
        "type": "계산 단위",
        "hotspot": [
          "fact-example"
        ],
        "label": "계산에 쓴 숫자의 단위가 없다",
        "why": "30,000은 ‘명’, 100은 ‘km²’라고 밝혀야 무엇을 무엇으로 나눴는지 알 수 있다.",
        "wrong": [
          "면적을 인구로 나누어야 하므로 두 숫자의 자리를 바꿔야 한다.",
          "비율이므로 마지막에 100을 곱해야 한다."
        ]
      },
      {
        "id": "e3",
        "type": "시점",
        "hotspot": [
          "time"
        ],
        "label": "기준 시점이 없다",
        "why": "인구는 해마다 달라지므로 언제의 자료인지 적어야 다른 지도와 비교할 수 있다.",
        "wrong": [
          "지도를 인쇄한 날짜만 적으면 충분하다.",
          "면적은 변하지 않으므로 시점을 적을 필요가 없다."
        ]
      }
    ],
    "trap": {
      "statement": "인구 밀도가 가장 높은 지역은 총인구도 가장 많다.",
      "answer": false,
      "why": "인구 밀도는 인구를 면적으로 나눈 값이다. 면적이 좁으면 총인구가 적어도 밀도는 높을 수 있다."
    }
  },
  {
    "id": "wrong-denominator",
    "standard": "12세지03-01",
    "title": "뒤바뀐 분모",
    "concept": "부양비와 고령화율은 나누는 수(분모)가 서로 다르다.",
    "term": "노년 부양비",
    "mapTitle": "지역별 노년 부양비",
    "time": "2026년(가상)",
    "map": "<svg viewBox=\"0 0 346 246\" role=\"group\" aria-label=\"가상 지역 네 곳의 노년 부양비 지도\"><g data-part=\"region-ga\" data-label=\"가 지역 60, 유 20, 생 50, 노 30\"><path d=\"M20 20L70 24L120 10L116 70L130 128L134 180L118 232L72 220L24 226L8 172L12 118L26 70Z\" fill=\"#2f669f\" stroke=\"#191919\" stroke-width=\"2\"/><text x=\"72\" y=\"96\" text-anchor=\"middle\" fill=\"#fff\" font-weight=\"700\"><tspan font-size=\"16\">가</tspan><tspan x=\"72\" dy=\"20\" font-size=\"18\">60</tspan><tspan x=\"72\" dy=\"17\" font-size=\"13\">유 20</tspan><tspan x=\"72\" dy=\"17\" font-size=\"13\">생 50</tspan><tspan x=\"72\" dy=\"17\" font-size=\"13\">노 30</tspan></text></g><g data-part=\"region-na\" data-label=\"나 지역 15, 유 25 · 생 60, 노 15\"><path d=\"M120 10L176 8L230 24L238 68L222 112L178 110L130 128L116 70Z\" fill=\"#dcebf8\" stroke=\"#191919\" stroke-width=\"2\"/><text x=\"176\" y=\"42\" text-anchor=\"middle\" fill=\"#191919\" font-weight=\"700\"><tspan font-size=\"16\">나</tspan><tspan x=\"176\" dy=\"20\" font-size=\"18\">15</tspan><tspan x=\"176\" dy=\"17\" font-size=\"13\">유 25 · 생 60</tspan><tspan x=\"176\" dy=\"17\" font-size=\"13\">노 15</tspan></text></g><g data-part=\"region-da\" data-label=\"다 지역 80, 유 10, 생 50, 노 40\"><path d=\"M230 24L284 28L330 16L322 70L334 124L340 178L326 230L284 218L236 222L218 166L222 112L238 68Z\" fill=\"#123f7d\" stroke=\"#191919\" stroke-width=\"2\"/><text x=\"282\" y=\"96\" text-anchor=\"middle\" fill=\"#fff\" font-weight=\"700\"><tspan font-size=\"16\">다</tspan><tspan x=\"282\" dy=\"20\" font-size=\"18\">80</tspan><tspan x=\"282\" dy=\"17\" font-size=\"13\">유 10</tspan><tspan x=\"282\" dy=\"17\" font-size=\"13\">생 50</tspan><tspan x=\"282\" dy=\"17\" font-size=\"13\">노 40</tspan></text></g><g data-part=\"region-ra\" data-label=\"라 지역 20, 유 28 · 생 60, 노 12\"><path d=\"M130 128L178 110L222 112L218 166L236 222L178 238L118 232L134 180Z\" fill=\"#9cc3e6\" stroke=\"#191919\" stroke-width=\"2\"/><text x=\"176\" y=\"150\" text-anchor=\"middle\" fill=\"#191919\" font-weight=\"700\"><tspan font-size=\"16\">라</tspan><tspan x=\"176\" dy=\"20\" font-size=\"18\">20</tspan><tspan x=\"176\" dy=\"17\" font-size=\"13\">유 28 · 생 60</tspan><tspan x=\"176\" dy=\"17\" font-size=\"13\">노 12</tspan></text></g></svg>",
    "facts": [
      {
        "id": "key",
        "label": "작은 글씨",
        "text": "유 = 0~14세, 생 = 15~64세, 노 = 65세 이상 (천 명, 가상 수치)"
      },
      {
        "id": "dep",
        "label": "노년 부양비",
        "text": "65세 이상 ÷ 전체 인구 × 100"
      },
      {
        "id": "aging",
        "label": "고령화율",
        "text": "65세 이상 ÷ 생산가능인구(15~64세) × 100"
      }
    ],
    "legend": {
      "title": "노년 부양비",
      "unit": "%",
      "classes": [
        {
          "label": "20 미만",
          "color": "#dcebf8"
        },
        {
          "label": "20 이상 ~ 40 미만",
          "color": "#9cc3e6"
        },
        {
          "label": "40 이상 ~ 70 미만",
          "color": "#2f669f"
        },
        {
          "label": "70 이상",
          "color": "#123f7d"
        }
      ]
    },
    "errors": [
      {
        "id": "e1",
        "type": "부양비 분모",
        "hotspot": [
          "fact-dep"
        ],
        "label": "노년 부양비의 분모가 틀렸다",
        "why": "노년 부양비의 분모는 전체 인구가 아니라 생산가능인구(15~64세)다.",
        "wrong": [
          "노년 부양비의 분모는 유소년 인구(0~14세)다.",
          "분모는 맞고 분자가 유소년 인구여야 한다."
        ]
      },
      {
        "id": "e2",
        "type": "고령화율 분모",
        "hotspot": [
          "fact-aging"
        ],
        "label": "고령화율의 분모가 틀렸다",
        "why": "고령화율은 전체 인구에서 65세 이상이 차지하는 비율이므로 분모는 전체 인구다.",
        "wrong": [
          "고령화율의 분모는 65세 미만 인구다.",
          "고령화율에는 100을 곱하면 안 된다."
        ]
      },
      {
        "id": "e3",
        "type": "잘못 계산한 지역",
        "hotspot": [
          "region-na"
        ],
        "label": "나 지역만 전체 인구로 나누었다",
        "why": "나 지역은 15 ÷ 60 × 100 = 25여야 한다. 15는 전체 인구 100으로 나눈 고령화율이다.",
        "wrong": [
          "나 지역은 25 ÷ 60 × 100으로 계산해 약 42여야 한다.",
          "나 지역은 유소년이 많으므로 노년 부양비를 구할 수 없다."
        ]
      }
    ],
    "trap": {
      "statement": "노년 부양비와 고령화율은 분모가 같다.",
      "answer": false,
      "why": "노년 부양비의 분모는 생산가능인구, 고령화율의 분모는 전체 인구다."
    }
  }
];
