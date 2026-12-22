/* 학생용 JSON 스키마 v1 검사. 브라우저와 node 테스트가 같은 파일을 쓴다.
   허용한 키만 통과시키므로 목록에 없는 키(교사용 정보 포함)는 이름과 무관하게 모두 걸린다. */
(function (root) {
  const STATUS = ['실측', '가상', '모형'];
  const text = v => typeof v === 'string' && v.trim() !== '';
  const num = v => typeof v === 'number' && Number.isFinite(v);

  function validate(app, code) {
    const errors = [];
    const fail = (at, why) => errors.push(at + ': ' + why);
    // 필수·선택 키 검사. 객체가 아니면 false
    const keys = (o, at, must, may) => {
      if (!o || typeof o !== 'object' || Array.isArray(o)) { fail(at, '객체가 아님'); return false; }
      must.forEach(k => { if (!(k in o)) fail(at, k + ' 없음'); });
      Object.keys(o).forEach(k => { if (!must.includes(k) && !(may || []).includes(k)) fail(at, '허용되지 않은 키 ' + k); });
      return true;
    };
    const texts = (o, at, names) => names.forEach(k => { if (!text(o[k])) fail(at + '.' + k, '빈 문자열이거나 문자열이 아님'); });
    const nums = (o, at, names) => names.forEach(k => { if (!num(o[k]) || o[k] < 0) fail(at + '.' + k, '0 이상 숫자가 아님'); });
    const list = (v, at, min, max) => {
      if (!Array.isArray(v) || v.length < min || v.length > max) { fail(at, min + '~' + max + '개 배열이 아님'); return []; }
      return v;
    };
    const choices = (v, at, min, max) => {
      const seen = new Set();
      list(v, at, min, max).forEach((c, i) => {
        if (!keys(c, at + i, ['id', 'label'])) return;
        texts(c, at + i, ['id', 'label']);
        if (seen.has(c.id)) fail(at + i, 'id 중복'); seen.add(c.id);
      });
      return seen;
    };
    const figure = (f, at) => {
      if (!keys(f, at, ['src', 'alt'])) return;
      texts(f, at, ['src', 'alt']);
      if (!/^assets\/[\w-]+\.svg$/.test(f.src)) fail(at + '.src', 'assets/ 안의 SVG 상대경로만 허용');
    };

    const widgets = {
      A(w) {
        keys(w, 'widget', ['type', 'hookFigure', 'data'], ['caption']);
        figure(w.hookFigure, 'widget.hookFigure');
        list(w.data, 'widget.data', 2, 3).forEach((c, i) => {
          const at = 'widget.data' + i;
          if (!keys(c, at, ['name', 'figure', 'facts'])) return;
          texts(c, at, ['name']); figure(c.figure, at + '.figure');
          list(c.facts, at + '.facts', 1, 4).forEach((f, j) => { if (keys(f, at + '.facts' + j, ['label', 'value'])) texts(f, at + '.facts' + j, ['label', 'value']); });
        });
      },
      B(w, ids) {
        keys(w, 'widget', ['type', 'base', 'layers', 'data'], ['caption']);
        figure(w.base, 'widget.base');
        const layers = list(w.layers, 'widget.layers', 2, 3).filter((l, i) => {
          if (!keys(l, 'widget.layers' + i, ['key', 'label', 'unit'])) return false;
          texts(l, 'widget.layers' + i, ['key', 'label']); return true;
        }).map(l => l.key);
        list(w.data, 'widget.data', 2, 6).forEach((p, i) => {
          const at = 'widget.data' + i;
          if (!keys(p, at, ['id', 'name', 'x', 'y', ...layers])) return;
          texts(p, at, ['id', 'name']); nums(p, at, ['x', 'y', ...layers]);
          if (!ids.has(p.id)) fail(at, 'hook.choices에 없는 id');
        });
      },
      C(w) {
        keys(w, 'widget', ['type', 'axisMax', 'data'], ['caption', 'hookMode', 'compare', 'unit']);
        nums(w, 'widget', ['axisMax']);
        if ('hookMode' in w && w.hookMode !== 'sum') fail('widget.hookMode', 'sum만 허용');
        if (w.compare && keys(w.compare, 'widget.compare', ['over', 'under'])) texts(w.compare, 'widget.compare', ['over', 'under']);
        list(w.data, 'widget.data', 2, 4).forEach((t, i) => {
          const at = 'widget.data' + i;
          if (!keys(t, at, ['name', 'bars'])) return;
          texts(t, at, ['name']);
          const bars = list(t.bars, at + '.bars', w.compare ? 2 : 1, 2);
          bars.forEach((b, j) => {
            if (!keys(b, at + '.bars' + j, ['label', 'parts'])) return;
            texts(b, at + '.bars' + j, ['label']);
            let sum = 0;
            list(b.parts, at + '.parts', 1, 4).forEach((p, k) => {
              if (!keys(p, at + '.parts' + k, ['label', 'value'])) return;
              texts(p, at + '.parts' + k, ['label']); nums(p, at + '.parts' + k, ['value']); sum += p.value;
            });
            if (sum > w.axisMax) fail(at, '합계가 axisMax보다 큼');
          });
        });
      },
      D(w) {
        if (w.mode === 'split') {
          keys(w, 'widget', ['type', 'mode', 'unit', 'labels', 'data'], ['caption']);
          const L = ['whole', 'part', 'rest', 'result', 'action'];
          if (keys(w.labels, 'widget.labels', L)) texts(w.labels, 'widget.labels', L);
          list(w.data, 'widget.data', 2, 3).forEach((d, i) => {
            const at = 'widget.data' + i;
            if (!keys(d, at, ['name', 'import', 'topShare', 'exposure'])) return;
            texts(d, at, ['name']); nums(d, at, ['import', 'topShare', 'exposure']);
            if (d.import > 100 || d.topShare > 100) fail(at, '100%를 넘음');
            if (Math.abs(d.import * d.topShare / 100 - d.exposure) > 0.001) fail(at, 'exposure 계산 불일치');
          });
        } else if (w.mode === 'regroup') {
          keys(w, 'widget', ['type', 'mode', 'labels', 'groups', 'measures', 'data'], ['caption']);
          const L = ['before', 'after', 'count'];
          if (keys(w.labels, 'widget.labels', L)) texts(w.labels, 'widget.labels', L);
          const groups = list(w.groups, 'widget.groups', 2, 4).filter((g, i) => keys(g, 'widget.groups' + i, ['key', 'label'])).map(g => g.key);
          const measures = list(w.measures, 'widget.measures', 2, 2).filter((m, i) => keys(m, 'widget.measures' + i, ['key', 'label', 'formula', 'unit', 'over'], ['under']));
          if (!keys(w.data, 'widget.data', ['unit', 'before', 'after'])) return;
          ['before', 'after'].forEach(side => {
            const at = 'widget.data.' + side, d = w.data[side], names = [...groups, ...measures.map(m => m.key)];
            if (!keys(d, at, names)) return;
            nums(d, at, names);
            measures.forEach(m => {
              const sum = ks => ks.reduce((s, k) => s + d[k], 0);
              // under가 있으면 비율형(분자 ÷ 분모 × 100), 없으면 합계형(over의 합)
              const ratio = 'under' in m;
              if (!(ratio ? [m.over, m.under] : [m.over]).every(ks => Array.isArray(ks) && ks.length && ks.every(k => groups.includes(k)))) return fail(at, m.key + ' 분자·분모 구성 오류');
              if (!ratio) { if (!(Math.abs(sum(m.over) - d[m.key]) <= 0.05)) fail(at, m.key + ' 합계 불일치'); return; }
              if (!(Math.abs(sum(m.over) / sum(m.under) * 100 - d[m.key]) <= 0.05)) fail(at, m.key + ' 계산 불일치');
            });
          });
        } else fail('widget.mode', 'split 또는 regroup이 아님');
      }
    };

    if (!keys(app, 'app', ['schema', 'code', 'title', 'hook', 'twist', 'concept', 'transfer', 'source'])) return errors;
    if (app.schema !== 1) fail('schema', '1이 아님');
    texts(app, 'app', ['code', 'title']);
    if (!/^\d{2}-\d{2}$/.test(app.code)) fail('code', '00-00 형식이 아님');
    if (code !== undefined && app.code !== code) fail('code', '파일명과 다름');

    let ids = new Set();
    if (keys(app.hook, 'hook', ['question', 'given', 'choices'])) {
      texts(app.hook, 'hook', ['question', 'given']);
      // 기본은 2~3개, 지도에서 지점을 고르는 B만 5개까지
      const isMap = app.twist && app.twist.widget && app.twist.widget.type === 'B';
      ids = choices(app.hook.choices, 'hook.choices', 2, isMap ? 5 : 3);
    }
    if (keys(app.twist, 'twist', ['line', 'cause', 'widget'])) {
      texts(app.twist, 'twist', ['line', 'cause']);
      const w = app.twist.widget;
      if (!w || !Object.prototype.hasOwnProperty.call(widgets, w.type)) fail('widget.type', 'A~D가 아님');
      else widgets[w.type](w, ids);
    }
    if (keys(app.concept, 'concept', ['terms', 'text'])) {
      texts(app.concept, 'concept', ['text']);
      list(app.concept.terms, 'concept.terms', 1, 3).forEach((t, i) => { if (!text(t)) fail('concept.terms' + i, '빈 용어'); });
    }
    if (keys(app.transfer, 'transfer', ['today', 'item'])) {
      texts(app.transfer, 'transfer', ['today']);
      if (keys(app.transfer.item, 'transfer.item', ['data', 'prompt', 'choices'])) {
        texts(app.transfer.item, 'transfer.item', ['data', 'prompt']);
        choices(app.transfer.item.choices, 'transfer.item.choices', 3, 4);
      }
    }
    if (keys(app.source, 'source', ['status', 'org', 'year', 'note'])) {
      if (!STATUS.includes(app.source.status)) fail('source.status', '실측·가상·모형이 아님');
      texts(app.source, 'source', ['note']);
      if (app.source.status === '실측') {
        texts(app.source, 'source', ['org']);
        if (!/^\d{4}/.test(String(app.source.year))) fail('source.year', '실측 자료의 연도 없음');
      }
    }
    return errors;
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = validate;
  else (root.WG = root.WG || {}).validate = validate;
})(this);
