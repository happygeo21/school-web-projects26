/* 소리노트 — 화면과 받아쓰기 흐름
 *
 * 받아쓰기 자체는 TinyASR WebAssembly(worker.js)가 이 기기 안에서 한다.
 * 인터넷은 처음 한 번 모델 파일(ko.tzf.gz 등)을 Hugging Face에서 내려받을 때만 쓴다.
 * 원본: dkaraush/tinyasr(https://github.com/dkaraush/tinyasr, Apache License 2.0)의 web/index.html을 참고해
 *   한국어 화면·녹음/파일 입력·AudioWorklet 16 kHz 변환·.srt 내보내기·최근 목록을 이 앱에 맞게 고쳐 씀(변경 사항 전문은 LICENSE-UPSTREAM.txt).
 */
(() => {
  'use strict';

  const $ = id => document.getElementById(id);

  /* ---------------- 상수 ---------------- */
  const PACKS = {
    ko: { file: 'ko.tzf.gz', label: '한국어 모델', sizeText: '36.0 MB', bytes: 37771646 },
    en: { file: 'en-ru-uk.tzf.gz', label: '영어 모델', sizeText: '31.9 MB', bytes: 33400935 },
  };
  const HELPERS = [
    { key: 'vad', file: 'silero_vad.onnx.gz', label: '음성 구간 찾기', bytes: 1936861, optional: false },
    { key: 'para', file: 'tinypar.tpar.gz', label: '문단 나누기', bytes: 714826, optional: true },
  ];
  const LID = { key: 'lid', file: 'tinylid.bin.gz', label: '언어 감지', sizeText: '3.7 MB', bytes: 3877996 };

  // Hugging Face(TelegramMessenger/TinyASR)가 공식 창고. 둘째·셋째는 같은 파일의 GitHub 사본이다.
  const MODEL_HOSTS = [
    'https://huggingface.co/TelegramMessenger/TinyASR/resolve/main/models/',
    'https://dkaraush.github.io/tinyasr/models/',
    'https://raw.githubusercontent.com/dkaraush/tinyasr/main/models/',
  ];

  const CACHE_NAME = 'soorinote-models-v1';
  const HIST_KEY = 'soorinote.history.v1';
  const HIST_MAX = 30;
  const TAGS = ['답사 인터뷰', '수업 아이디어', '영상 자막', '메모'];
  const LANG_TEXT = { ko: '한국어', en: '영어', ru: '러시아어', uk: '우크라이나어' };
  const EN_PACK_CODES = ['en', 'ru', 'uk'];
  const WORKLET_SRC = `class P extends AudioWorkletProcessor{constructor(){super();this.r=sampleRate/16000;this.t=0;this.p=0;this.q=0;this.o=[]}
process(i){const c=i[0]&&i[0][0];if(!c)return true;const r=this.r,n=c.length,x=new Float32Array(n);
for(let j=0;j<n;j++){const a=j>0?c[j-1]:this.p,b=c[j],d=j+1<n?c[j+1]:c[j];x[j]=r>=2?(a+b+d)/3:b}
let t=this.t;while(t<n-1){const k=Math.floor(t),f=t-k,a=k<0?this.q:x[k];this.o.push(a+(x[k+1]-a)*f);t+=r}
this.t=t-n;this.p=c[n-1];this.q=x[n-1];
if(this.o.length>=640){const o=Float32Array.from(this.o);this.o=[];this.port.postMessage(o,[o.buffer])}return true}}
registerProcessor("p",P)`;

  /* ---------------- 요소 ---------------- */
  const el = {
    langGroup: $('langGroup'), modelChip: $('modelChip'), prefetchBtn: $('prefetchBtn'),
    timer: $('timer'), levelFill: $('levelFill'), recBtn: $('recBtn'), recBtnLabel: $('recBtnLabel'),
    fileBtn: $('fileBtn'), fileInput: $('fileInput'),
    progressBox: $('progressBox'), progressLabel: $('progressLabel'), progressPct: $('progressPct'), bar: $('bar'),
    status: $('status'),
    transcript: $('transcript'), metaLine: $('metaLine'), tagGroup: $('tagGroup'),
    copyBtn: $('copyBtn'), txtBtn: $('txtBtn'), srtBtn: $('srtBtn'), srtNote: $('srtNote'), saveNote: $('saveNote'),
    histFilter: $('histFilter'), histList: $('histList'), histEmpty: $('histEmpty'), clearHist: $('clearHist'),
    toast: $('toast'),
  };

  /* ---------------- 상태 ---------------- */
  const state = {
    lang: 'ko', busy: false, recording: false, rec: null,
    activeId: null, tag: null, filter: 'all',
    duration: 0, rawText: '', cues: [], words: [],
    hist: [], cached: { ko: false, en: false, auto: false },
    timestamp: '',
  };
  let appReady = false;

  /* ---------------- 작은 도우미 ---------------- */
  const fmtMB = n => (n / 1048576).toFixed(1);
  const pad2 = n => String(n).padStart(2, '0');
  const fmtClock = sec => {
    sec = Math.max(0, Math.floor(sec));
    return `${pad2(Math.floor(sec / 60))}:${pad2(sec % 60)}`;
  };
  const fmtDurKo = sec => {
    if (sec < 60) return `${sec < 10 ? sec.toFixed(1) : Math.round(sec)}초`;
    return `${Math.floor(sec / 60)}분 ${Math.round(sec % 60)}초`;
  };
  const norm = s => String(s || '').replace(/\s+/g, ' ').trim();
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  function fmtDate(iso) {
    const d = new Date(iso);
    if (isNaN(d)) return '';
    return `${d.getMonth() + 1}월 ${d.getDate()}일 ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }
  function stamp() {
    const d = new Date();
    return `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}-${pad2(d.getHours())}${pad2(d.getMinutes())}`;
  }
  function setState(s) { document.documentElement.dataset.state = s; }
  function setStatus(msg, kind) {
    el.status.textContent = msg;
    el.status.className = 'status' + (kind ? ' ' + kind : '');
  }
  let toastTimer = 0;
  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.toast.hidden = true; }, 2200);
  }
  function humanError(err) {
    const m = String((err && err.message) || err || '');
    if (/Failed to fetch|NetworkError|Load failed|network/i.test(m)) {
      return '인터넷에서 모델을 받지 못했어요. 연결을 확인한 뒤 다시 시도해 주세요.';
    }
    return m || '알 수 없는 문제가 생겼어요.';
  }

  /* ---------------- 모델 내려받기와 Cache API 보관 ---------------- */
  let cachePromise = null;
  function openCache() {
    if (!cachePromise) {
      cachePromise = ('caches' in window ? caches.open(CACHE_NAME).catch(() => null) : Promise.resolve(null));
    }
    return cachePromise;
  }
  const cacheKey = name => new URL('model-cache/' + name, location.href).href;
  async function cacheMatch(name) {
    const c = await openCache();
    if (!c) return null;
    try { return await c.match(cacheKey(name)); } catch (_) { return null; }
  }
  async function cachePut(name, buf) {
    const c = await openCache();
    if (!c) return;
    try { await c.put(cacheKey(name), new Response(new Blob([buf], { type: 'application/gzip' }))); }
    catch (e) { console.warn('모델 저장을 건너뜀', name, e); }
  }
  async function isCached(F) { return !!(await cacheMatch(F.file)); }

  function showProgress(label, fraction, pctText) {
    el.progressBox.hidden = false;
    el.progressLabel.textContent = label;
    el.progressPct.textContent = pctText || '';
    el.bar.value = Math.max(0, Math.min(100, Math.round(fraction * 100)));
  }
  function hideProgress() { el.progressBox.hidden = true; el.bar.value = 0; }

  async function loadResource(F, onProgress) {
    const cached = await cacheMatch(F.file);
    if (cached) {
      onProgress && onProgress(1, 1, true);
      return await cached.arrayBuffer();
    }
    let lastErr = null;
    for (const host of MODEL_HOSTS) {
      const url = host + F.file;
      try {
        const res = await fetch(url, { mode: 'cors', cache: 'no-store' });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const total = Number(res.headers.get('content-length')) || F.bytes || 0;
        let buf;
        if (res.body && res.body.getReader) {
          const reader = res.body.getReader();
          const parts = [];
          let got = 0;
          for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            parts.push(value); got += value.length;
            onProgress && onProgress(got, total || got, false);
          }
          buf = await new Blob(parts).arrayBuffer();
        } else {
          buf = await res.arrayBuffer();
          onProgress && onProgress(buf.byteLength, buf.byteLength, false);
        }
        const u8 = new Uint8Array(buf);
        if (u8.length < 2 || u8[0] !== 0x1f || u8[1] !== 0x8b) throw new Error('모델 파일이 올바르지 않아요');
        await cachePut(F.file, buf);
        return buf;
      } catch (e) {
        lastErr = e;
        console.warn('내려받기 실패', url, e);
      }
    }
    if (!navigator.onLine) {
      throw new Error('인터넷에 연결되어 있지 않아요. 와이파이에서 한 번만 모델을 받으면 그 뒤로는 인터넷 없이도 받아쓰기 돼요.');
    }
    throw new Error(`${F.label}을(를) 내려받지 못했어요 (${(lastErr && lastErr.message) || '연결 오류'}). 잠시 뒤 다시 시도해 주세요.`);
  }

  async function gunzip(buf) {
    const b = new Uint8Array(buf, 0, Math.min(2, buf.byteLength));
    if (b[0] !== 0x1f || b[1] !== 0x8b) return buf;
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('이 브라우저는 압축 풀기를 지원하지 않아요. 브라우저를 최신 버전으로 올려 주세요.');
    }
    return await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }

  /* ---------------- 작업자(Worker) 연결 ---------------- */
  let worker = null;
  let workerReady = null;
  let seq = 0;
  const pending = new Map();
  const jobHandlers = new Map();

  async function fetchWasm() {
    const get = async name => {
      const res = await fetch(name, { cache: 'force-cache' });
      if (!res.ok) throw new Error(`${name} (${res.status})`);
      return res.arrayBuffer();
    };
    try {
      const relaxed = await get('tinyasr-relaxed.wasm');
      if (WebAssembly.validate(relaxed)) return relaxed;
    } catch (e) { console.warn(e); }
    return await get('tinyasr.wasm');
  }

  function onWorkerMessage(ev) {
    const m = ev.data;
    if (m.id != null && pending.has(m.id)) {
      const p = pending.get(m.id);
      pending.delete(m.id);
      if (m.type === 'error') p.reject(new Error(m.message)); else p.resolve(m);
      return;
    }
    const h = m.id != null ? jobHandlers.get(m.id) : null;
    if (!h) return;
    if (m.type === 'words') h.onWords && h.onWords(m.words);
    else if (m.type === 'progress') h.onProgress && h.onProgress(m.done, m.lang);
    else if (m.type === 'done') { jobHandlers.delete(m.id); h.resolve(m); }
    else if (m.type === 'error') { jobHandlers.delete(m.id); h.reject(new Error(m.message)); }
  }

  function rpc(type, payload, transfer) {
    return new Promise((resolve, reject) => {
      if (!worker) { reject(new Error('받아쓰기 엔진이 준비되지 않았어요. 다시 시도해 주세요.')); return; }
      const id = ++seq;
      pending.set(id, { resolve, reject });
      try {
        worker.postMessage(Object.assign({ type, id }, payload || {}), transfer || []);
      } catch (e) {
        pending.delete(id);
        reject(e);
      }
    });
  }

  // 작업자가 죽었을 때(메모리 부족 등): 대기 중인 일을 모두 실패로 끝내고,
  // 작업자·모델 상태를 비워 다음 시도에서 새로 시작할 수 있게 한다.
  function failWorker(reason) {
    const err = new Error(reason || '받아쓰기 엔진에 문제가 생겼어요. 다시 시도해 주세요.');
    err.workerFailed = true;
    for (const p of pending.values()) { try { p.reject(err); } catch (_) {} }
    pending.clear();
    for (const h of jobHandlers.values()) { try { h.reject(err); } catch (_) {} }
    jobHandlers.clear();
    const w = worker;
    worker = null;
    workerReady = null;
    helpersReady = null;
    modelLoaded.clear();
    modelLoading.clear();
    lidLangs = null;
    lidLoading = null;
    if (w) {
      try { w.onerror = null; w.onmessage = null; w.terminate(); } catch (_) {}
    }
  }

  function ensureWorker() {
    if (workerReady) return workerReady;
    workerReady = (async () => {
      const bytes = await fetchWasm();
      const w = new Worker('worker.js');
      worker = w;
      w.onmessage = onWorkerMessage;
      w.onerror = e => {
        console.warn('받아쓰기 작업자 오류:', e && e.message);
        failWorker('받아쓰기 엔진에 문제가 생겼어요. 다시 시도해 주세요.');
      };
      const r = await rpc('init', { wasm: bytes }, [bytes]);
      return r.version;
    })().catch(err => {
      failWorker();
      if (err && err.workerFailed) throw err;
      throw new Error('받아쓰기 엔진을 불러오지 못했어요. (' + humanError(err) + ')');
    });
    return workerReady;
  }

  let helpersReady = null;
  function ensureHelpers() {
    if (helpersReady) return helpersReady;
    helpersReady = (async () => {
      await ensureWorker();
      const out = {};
      for (const H of HELPERS) {
        let buf;
        try {
          buf = await loadResource(H, (got, total, cached) => {
            if (cached) { setStatus(`${H.label} 준비물을 여는 중…`); showProgress(`${H.label} 여는 중`, 1); }
            else { setStatus(`${H.label} 준비물을 내려받는 중… ${fmtMB(got)} / ${fmtMB(total)} MB`); showProgress(`${H.label} 내려받는 중`, total ? got / total : 0, `${fmtMB(got)} / ${fmtMB(total)} MB`); }
          });
          out[H.key] = await gunzip(buf);
        } catch (e) {
          if (H.optional) { out[H.key] = null; continue; }
          throw e;
        }
      }
      await rpc('helpers', { vad: out.vad, para: out.para || null }, out.para ? [out.vad, out.para] : [out.vad]);
    })().catch(err => { helpersReady = null; throw err; });
    return helpersReady;
  }

  const modelLoaded = new Set();
  const modelLoading = new Map();
  function ensureModel(packKey) {
    const P = PACKS[packKey];
    if (modelLoaded.has(P.file)) return Promise.resolve();
    if (modelLoading.has(P.file)) return modelLoading.get(P.file);
    const p = (async () => {
      await ensureHelpers();
      let gz = await loadResource(P, (got, total, cached) => {
        if (cached) { setStatus(`${P.label}을(를) 여는 중…`); showProgress(`${P.label} 여는 중`, 1); }
        else { setStatus(`${P.label} 내려받는 중… (처음 한 번만) ${fmtMB(got)} / ${fmtMB(total)} MB`); showProgress(`${P.label} 내려받는 중`, total ? got / total : 0, `${fmtMB(got)} / ${fmtMB(total)} MB`); }
      });
      if (!modelLoaded.has(P.file)) {
        setStatus(`${P.label}을(를) 펴는 중…`);
        showProgress(`${P.label} 준비 중`, 1);
        const plain = await gunzip(gz);
        gz = null;
        await rpc('model', { file: P.file, buf: plain }, [plain]);
        modelLoaded.add(P.file);
      }
    })().finally(() => modelLoading.delete(P.file));
    modelLoading.set(P.file, p);
    return p;
  }

  let lidLangs = null;
  let lidLoading = null;
  function ensureLid() {
    if (lidLangs) return Promise.resolve(lidLangs);
    if (lidLoading) return lidLoading;
    lidLoading = (async () => {
      await ensureHelpers();
      const gz = await loadResource(LID, (got, total, cached) => {
        if (cached) { setStatus('언어 감지 준비물을 여는 중…'); showProgress('언어 감지 여는 중', 1); }
        else { setStatus(`언어 감지 준비물을 내려받는 중… ${fmtMB(got)} / ${fmtMB(total)} MB`); showProgress('언어 감지 내려받는 중', total ? got / total : 0, `${fmtMB(got)} / ${fmtMB(total)} MB`); }
      });
      showProgress('언어 감지 준비 중', 1);
      const plain = await gunzip(gz);
      const r = await rpc('lidinit', { model: plain }, [plain]);
      lidLangs = r.langs;
      return lidLangs;
    })().finally(() => { lidLoading = null; });
    return lidLoading;
  }

  async function detectLanguage(x) {
    await ensureLid();
    const ask = async (start, count) => {
      const copy = x.slice(start, Math.min(x.length, start + count));
      return await rpc('detect', { x: copy.buffer }, [copy.buffer]);
    };
    const MAX = 60 * 16000;
    let r = await ask(0, MAX);
    if (!r.probs && x.length > MAX) {
      const mid = Math.max(0, Math.floor(x.length / 2 - 15 * 16000));
      const r2 = await ask(mid, 30 * 16000);
      if (r2.probs) r = r2;
    }
    return r;
  }

  function pickFromProbs(probs, langs) {
    const get = l => { const i = langs.indexOf(l); return i >= 0 ? probs[i] : 0; };
    let top = { lang: '', p: -1 };
    for (let i = 0; i < langs.length; i++) if (probs[i] > top.p) top = { lang: langs[i], p: probs[i] };
    if (top.lang === 'ko') return { pack: 'ko', code: 'ko', label: '한국어', conf: top.p, top: top.lang, supported: true };
    if (EN_PACK_CODES.includes(top.lang)) {
      return { pack: 'en', code: top.lang, label: LANG_TEXT[top.lang] || top.lang, conf: top.p, top: top.lang, supported: true };
    }
    const pKo = get('ko');
    const pEn = Math.max(...EN_PACK_CODES.map(get));
    if (top.lang === 'other' || top.lang === 'nospeech') {
      return { pack: 'ko', code: 'ko', label: '한국어', conf: pKo, top: top.lang, supported: false };
    }
    if (pKo >= pEn) return { pack: 'ko', code: 'ko', label: '한국어', conf: pKo, top: top.lang, supported: false };
    const bestEn = EN_PACK_CODES.reduce((a, b) => (get(b) > get(a) ? b : a), 'en');
    return { pack: 'en', code: bestEn, label: LANG_TEXT[bestEn] || bestEn, conf: pEn, top: top.lang, supported: false };
  }

  async function chooseAutoLanguage(x) {
    setStatus('어떤 언어인지 듣고 있어요…');
    showProgress('언어 감지 중', 1);
    const r = await detectLanguage(x);
    if (!r.probs) {
      return { pack: 'ko', code: 'ko', label: '한국어', autoNote: '말소리를 찾지 못해 한국어로 받아써요.' };
    }
    const pick = pickFromProbs(r.probs, r.langs);
    const pct = Math.round((pick.conf || 0) * 100);
    let autoNote;
    if (pick.supported) autoNote = `자동 감지: ${LANG_TEXT[pick.top] || pick.top} (${pct}%)`;
    else if (pick.top === 'other' || pick.top === 'nospeech') autoNote = '말소리를 뚜렷하게 듣지 못해 한국어로 받아써요.';
    else autoNote = `자동 감지: ${LANG_TEXT[pick.top] || pick.top}로 들려요. 이 앱은 한국어·영어만 받아써서 ${pick.label}로 받아쓸게요.`;
    return Object.assign({}, pick, { autoNote });
  }

  /* ---------------- 받아쓴 글 → 문장·자막 시간 ---------------- */
  function joinWords(words) {
    let out = '';
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const t = String(w.text == null ? '' : w.text);
      if (t === '\n' || t === '\n\n') { out += t; continue; }
      if (!t) continue;
      if (out && !w.join && !out.endsWith('\n') && !out.endsWith(' ')) out += ' ';
      out += t;
    }
    return out;
  }

  const END_PUNCT = /[.?!。？！…]["'”’)\]]*$/;
  // 자막 한 줄에 들어갈 수 있는 너비: 한글 1자 = 2, 영문·숫자 1자 = 1 (약 한글 21자 / 영문 42자)
  const LINE_UNITS = 42;
  const CUE_UNITS = 72; // 자막 두 줄 분량
  function textUnits(s) {
    let w = 0;
    for (const ch of String(s || '')) w += ch.codePointAt(0) >= 0x1100 ? 2 : 1;
    return w;
  }
  function buildCues(words, duration) {
    const cues = [];
    let cur = null;
    const flush = () => { if (cur && cur.t.trim()) cues.push(cur); cur = null; };
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const t = String(w.text == null ? '' : w.text);
      if (t === '\n' || t === '\n\n' || !t) { flush(); continue; }
      const st = Number(w.start) || 0, en = Number(w.end) || st;
      if (!cur) cur = { s: st, e: Math.max(en, st), t: '' };
      cur.t += (!cur.t || w.join ? '' : ' ') + t;
      cur.s = Math.min(cur.s, st);
      cur.e = Math.max(cur.e, en);
      const nxt = words[i + 1];
      const nxtText = nxt ? String(nxt.text == null ? '' : nxt.text) : '';
      const gap = nxt && nxtText !== '\n' && nxtText !== '\n\n' ? (Number(nxt.start) || 0) - en : Infinity;
      if (END_PUNCT.test(t) || gap > 0.65 || textUnits(cur.t) >= CUE_UNITS || cur.e - cur.s >= 6.5) flush();
    }
    flush();
    // 시간이 뒤섞이지 않게 정리
    let prev = 0;
    for (const c of cues) {
      if (c.s < prev) c.s = prev;
      if (!(c.e > c.s)) c.e = c.s + 0.35;
      if (duration > 0 && c.e > duration) c.e = Math.max(c.s + 0.2, duration);
      prev = c.e;
    }
    return cues;
  }

  // 고친 글을 자막 조각으로 나눈다. 소수점(3.14)·말줄임표(...)·겹친 구두점(?! )·닫는 따옴표는
  // 한 문장 안에 그대로 둔다 (예: "원주율은 3.14입니다." → 1조각, "안녕하세요... 정말?!" → 1조각).
  function splitEditedText(text) {
    const pieces = [];
    const clean = String(text || '').replace(/\r/g, '');
    const chars = Array.from(clean);
    const END = /[.?!。？！…]/;
    const CLOSE = /["'”’)\]」』】]/;
    const push = s => { const t = s.trim(); if (t) pieces.push(t); };
    let cur = '';
    let i = 0;
    while (i < chars.length) {
      const ch = chars[i++];
      if (ch === '\n') { push(cur); cur = ''; continue; }
      cur += ch;
      if (!END.test(ch)) {
        if (textUnits(cur) >= CUE_UNITS) {
          const sp = cur.lastIndexOf(' ');
          if (sp > 0 && textUnits(cur.slice(0, sp)) >= LINE_UNITS) { push(cur.slice(0, sp)); cur = cur.slice(sp + 1); }
          else { push(cur); cur = ''; }
        }
        continue;
      }
      // 이어지는 구두점은 한 묶음으로 (예: ?! , ... , !!)
      let run = ch;
      while (i < chars.length && END.test(chars[i])) {
        // 숫자 사이의 '.'은 소수점이라 문장 끝이 아니다
        if (chars[i] === '.' && /\d/.test(chars[i - 1]) && i + 1 < chars.length && /\d/.test(chars[i + 1])) break;
        run += chars[i++];
      }
      cur += run.slice(1);
      // 닫는 따옴표·괄호는 앞 구두점에 그대로 붙인다
      while (i < chars.length && CLOSE.test(chars[i])) cur += chars[i++];
      const ellipsis = /^[.。]{2,}$/.test(run) || /^…+$/.test(run);
      const next = i < chars.length ? chars[i] : '';
      const continues = next && next !== '\n' && !/\s/.test(next); // "안녕."이라고 처럼 말이 바로 이어짐
      if (ellipsis || continues) continue;
      push(cur); cur = '';
    }
    push(cur);
    return pieces;
  }

  function redistributeCues(text, cues, duration) {
    const pieces = splitEditedText(text);
    if (!pieces.length) return [];
    let t0 = cues.length ? cues[0].s : 0;
    let t1 = cues.length ? cues[cues.length - 1].e : (duration || pieces.length * 2.5);
    if (!(t1 > t0)) t1 = t0 + pieces.length * 2.5;
    const weights = pieces.map(p => Math.max(2, p.length));
    const total = weights.reduce((a, b) => a + b, 0);
    const out = [];
    let t = t0;
    for (let i = 0; i < pieces.length; i++) {
      const span = (t1 - t0) * (weights[i] / total);
      out.push({ s: t, e: t + span, t: pieces[i] });
      t += span;
    }
    return out;
  }

  function wrapCue(text) {
    const t = String(text || '').replace(/\s+/g, ' ').trim();
    if (textUnits(t) <= LINE_UNITS) return [t];
    let best = -1, bestScore = Infinity;
    for (let i = 1; i < t.length - 1; i++) {
      if (t[i] !== ' ') continue;
      const a = textUnits(t.slice(0, i)), b = textUnits(t.slice(i + 1));
      if (a > LINE_UNITS || b > LINE_UNITS) continue;
      const score = Math.max(a, b);
      if (score < bestScore) { bestScore = score; best = i; }
    }
    if (best < 0) {
      // 띄어쓰기가 없는 긴 낱말: 코드포인트 기준(이모지·서로게이트 쌍을 반 가르지 않게)으로 가운데쯤에서 나눈다
      const cp = Array.from(t);
      let mid = 0, acc = 0, half = textUnits(t) / 2;
      for (let i = 0; i < cp.length; i++) {
        acc += cp[i].codePointAt(0) >= 0x1100 ? 2 : 1;
        if (acc >= half) { mid = i + 1; break; }
      }
      mid = Math.max(1, Math.min(cp.length - 1, mid));
      return [cp.slice(0, mid).join('').trim(), cp.slice(mid).join('').trim()];
    }
    return [t.slice(0, best).trim(), t.slice(best + 1).trim()];
  }

  function srtTime(sec) {
    const ms = Math.max(0, Math.round(sec * 1000));
    const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000), s = Math.floor((ms % 60000) / 1000), r = ms % 1000;
    return `${pad2(h)}:${pad2(m)}:${pad2(s)},${String(r).padStart(3, '0')}`;
  }

  function srtFromCues(cues) {
    const sorted = cues.filter(c => c && String(c.t || '').trim()).map(c => ({ s: c.s, e: c.e, t: String(c.t).trim() })).sort((a, b) => a.s - b.s);
    const out = [];
    let prevEnd = 0;
    for (let i = 0; i < sorted.length; i++) {
      const c = sorted[i];
      let s = Math.max(0, c.s);
      if (s < prevEnd) s = prevEnd;
      let e = Math.max(c.e, s + 0.35);
      const nxt = sorted[i + 1];
      if (nxt && e > nxt.s) e = Math.max(s + 0.2, nxt.s - 0.02);
      prevEnd = e;
      out.push(String(i + 1), `${srtTime(s)} --> ${srtTime(e)}`, ...wrapCue(c.t), '');
    }
    return out.join('\n');
  }

  function buildSrtText() {
    const text = el.transcript.value.trim();
    if (!text) return '';
    let cues;
    if (state.rawText && norm(text) === norm(state.rawText) && state.cues.length) cues = state.cues;
    else if (state.cues.length) cues = redistributeCues(text, state.cues, state.duration);
    else cues = redistributeCues(text, [], state.duration || Math.max(3, text.length * 0.18));
    return srtFromCues(cues);
  }

  function refreshSrtNote() {
    const text = el.transcript.value.trim();
    const edited = !!(state.rawText && text && norm(text) !== norm(state.rawText));
    el.srtNote.hidden = !(edited && text);
  }

  /* ---------------- 받아쓰기 실행 ---------------- */
  function updateMeta(text) {
    el.metaLine.textContent = text || '아직 받아쓴 내용이 없어요';
  }

  async function transcribeNow(x, duration, sourceLabel, fileLabel) {
    await ensureWorker();
    let chosen;
    if (state.lang === 'auto') chosen = await chooseAutoLanguage(x);
    else chosen = { pack: state.lang, code: state.lang, label: LANG_TEXT[state.lang] };

    await ensureModel(chosen.pack);

    setState('transcribing');
    el.transcript.readOnly = true;
    state.words = [];
    el.transcript.value = '';
    updateMeta(`${chosen.label}로 받아쓰는 중…`);
    setStatus((chosen.autoNote ? chosen.autoNote + ' — ' : '') + `${chosen.label}로 받아쓰는 중…`);
    showProgress('받아쓰는 중', 0, '0%');

    const id = ++seq;
    const result = await new Promise((resolve, reject) => {
      jobHandlers.set(id, {
        onWords: words => {
          state.words.push(...words);
          el.transcript.value = joinWords(state.words).trim();
          el.transcript.scrollTop = el.transcript.scrollHeight;
        },
        onProgress: done => showProgress('받아쓰는 중', done, Math.round(done * 100) + '%'),
        resolve,
        reject,
      });
      worker.postMessage({ type: 'transcribe', id, file: PACKS[chosen.pack].file, lang: chosen.code, x: x.buffer, duration }, [x.buffer]);
    });

    el.transcript.readOnly = false;
    hideProgress();
    const text = joinWords(state.words).trim();
    el.transcript.value = text;
    state.rawText = text;
    state.duration = duration;
    state.cues = buildCues(state.words, duration);
    const finalLang = result.lang || chosen.code;
    const langLabel = LANG_TEXT[finalLang] || chosen.label;

    if (!text) {
      updateMeta('받아쓴 글이 없어요');
      setStatus('말소리를 찾지 못했어요. 마이크나 파일 소리를 확인하고 다시 해 보세요.', 'error');
      setState('error');
      refreshExport();
      return;
    }

    const secs = result.ms / 1000;
    const speed = result.rtf > 0 ? (1 / result.rtf) : 0;
    updateMeta(`${langLabel} · ${fmtDurKo(duration)} · ${state.cues.length}문장 · 실시간 대비 ${speed.toFixed(1)}배`);
    setStatus(
      (chosen.autoNote ? chosen.autoNote + ' · ' : '') +
      `다 됐어요. ${fmtDurKo(duration)} 분량을 ${secs < 10 ? secs.toFixed(1) : Math.round(secs)}초에 받아썼어요.`,
      'done'
    );
    state.timestamp = stamp();

    const entry = {
      id: newId(), at: new Date().toISOString(), tag: state.tag,
      langCode: finalLang, langLabel, dur: duration,
      text,
      cues: state.cues.map(c => ({ s: Math.round(c.s * 100) / 100, e: Math.round(c.e * 100) / 100, t: c.t })),
      rtf: Math.round(result.rtf * 100) / 100,
      source: sourceLabel, file: fileLabel || null,
    };
    state.activeId = entry.id;
    state.hist.unshift(entry);
    trimHistory();
    saveHist();
    renderHistory();
    refreshExport();
    refreshSrtNote();
    el.saveNote.hidden = false;
    el.saveNote.textContent = '이 기기에만 자동 저장됐어요. 고친 내용도 함께 저장돼요.';
    setState('done');
  }

  async function runTranscription(x, duration, sourceLabel, fileLabel) {
    if (state.busy) return;
    state.busy = true;
    syncControls();
    setState('preparing');
    try {
      await transcribeNow(x, duration, sourceLabel, fileLabel);
    } catch (e) {
      console.warn('받아쓰기 실패', e);
      hideProgress();
      el.transcript.readOnly = false;
      setStatus(humanError(e), 'error');
      setState('error');
    } finally {
      state.busy = false;
      el.transcript.readOnly = false;
      syncControls();
      refreshModelChip();
    }
  }

  async function handleFile(file) {
    if (!file || state.busy || state.recording) return;
    state.busy = true;
    syncControls();
    setState('preparing');
    try {
      if (!file.type || !/^(audio|video)\//.test(file.type)) {
        // 확장자만 맞으면 계속 시도한다 (일부 파일은 type이 비어 있다)
        if (!/\.(mp3|wav|m4a|aac|ogg|oga|webm|mp4|mov|flac)$/i.test(file.name || '')) {
          throw new Error('소리나 동영상 파일만 받아쓸 수 있어요. (mp3 · wav · m4a · mp4 · webm)');
        }
      }
      if (file.size > 1500 * 1024 * 1024) throw new Error('파일이 너무 커요. 1.5 GB까지 받을 수 있어요.');
      setStatus(`‘${file.name}’ 소리를 읽는 중…`);
      const arr = await file.arrayBuffer();
      let dec;
      const AC = window.AudioContext || window.webkitAudioContext;
      const tmp = new AC();
      try { dec = await tmp.decodeAudioData(arr); }
      finally { try { tmp.close(); } catch (_) {} }
      if (!dec || !dec.duration) throw new Error('이 파일에서 소리를 찾지 못했어요.');
      const frames = Math.max(1, Math.ceil(dec.duration * 16000));
      const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      const off = new OAC(1, frames, 16000);
      const src = off.createBufferSource();
      src.buffer = dec;
      src.connect(off.destination);
      src.start();
      const rendered = await off.startRendering();
      const x = rendered.getChannelData(0).slice();
      state.busy = false;
      await runTranscription(x, dec.duration, '파일', file.name);
    } catch (e) {
      console.warn('파일 받아쓰기 실패', e);
      state.busy = false;
      hideProgress();
      const msg = (e && /decode|Unable to decode/i.test(e.name + ' ' + e.message))
        ? '이 파일의 소리를 읽지 못했어요. mp3 · wav · m4a · mp4 파일인지 확인해 주세요.'
        : humanError(e);
      setStatus(msg, 'error');
      setState('error');
    } finally {
      state.busy = false;
      syncControls();
      el.fileInput.value = '';
    }
  }

  /* ---------------- 마이크 녹음 ---------------- */
  const micError = msg => { const e = new Error(msg); e.friendly = true; return e; };
  const micErrorText = err => {
    if (err && err.friendly) return err.message;
    const name = (err && err.name) || '';
    if (name === 'NotAllowedError' || name === 'SecurityError') return '마이크 권한이 꺼져 있어요. 주소창 옆 자물쇠(또는 사이트 설정)에서 마이크를 허용으로 바꿔 주세요.';
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') return '마이크를 찾지 못했어요. 이어폰이나 마이크가 연결됐는지 확인해 주세요.';
    if (name === 'NotReadableError') return '다른 앱이 마이크를 쓰고 있어요. 통화·녹음 앱을 닫고 다시 눌러 주세요.';
    return '마이크를 열지 못했어요. ' + ((err && err.message) || '');
  };

  function newAudioContext() {
    const AC = window.AudioContext || window.webkitAudioContext;
    return AC ? new AC() : null;
  }

  // gestureCtx: 사용자 클릭(제스처) 안에서 미리 만들어 resume()까지 해 둔 AudioContext.
  // 아이폰 Safari는 마이크 권한 창을 기다리는 동안 사용자 제스처가 풀려, 나중에 만든 AudioContext가
  // suspended에 머물며 무음 녹음이 될 수 있다. 그래서 클릭 처리 안에서 만들어 여기로 넘긴다.
  async function openMic(raw, onChunk, gestureCtx) {
    let stream = null;
    const ctx = gestureCtx || newAudioContext();
    if (!ctx) throw micError('이 브라우저에서는 마이크를 쓸 수 없어요. 파일로 받아쓰기를 이용해 주세요.');
    try {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: raw ? { echoCancellation: false, noiseSuppression: false, autoGainControl: false } : true,
        });
      } catch (e) {
        if (raw && e && (e.name === 'OverconstrainedError' || e.name === 'TypeError' || e.name === 'NotSupportedError')) {
          stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          raw = false;
        } else {
          throw e;
        }
      }
      if (!ctx.audioWorklet || typeof AudioWorkletNode === 'undefined') {
        throw micError('이 브라우저에서는 마이크 녹음을 쓸 수 없어요. 파일로 받아쓰기를 이용해 주세요.');
      }
      const url = URL.createObjectURL(new Blob([WORKLET_SRC], { type: 'text/javascript' }));
      try {
        await ctx.audioWorklet.addModule(url);
      } finally {
        URL.revokeObjectURL(url);
      }
      const src = ctx.createMediaStreamSource(stream);
      const node = new AudioWorkletNode(ctx, 'p');
      const mute = ctx.createGain();
      mute.gain.value = 0;
      node.port.onmessage = ev => onChunk(ev.data);
      src.connect(node);
      node.connect(mute);
      mute.connect(ctx.destination);
      if (ctx.state !== 'running') { try { await ctx.resume(); } catch (_) {} }
      if (ctx.state !== 'running') {
        throw micError('마이크 소리를 시작하지 못했어요. 잠시 뒤 ‘녹음 시작’을 다시 눌러 주세요.');
      }
      return { stream, ctx, src, node, mute, raw };
    } catch (e) {
      // 실패하면 마이크(stream)와 오디오 처리를 반드시 닫아 켜진 채 남지 않게 한다
      try { if (stream) stream.getTracks().forEach(t => t.stop()); } catch (_) {}
      try {
        if (ctx.state !== 'closed') { const p = ctx.close(); if (p && p.catch) p.catch(() => {}); }
      } catch (_) {}
      throw e;
    }
  }

  function closeMic(m) {
    try { if (m.node && m.node.port) m.node.port.onmessage = null; } catch (_) {}
    try { m.stream.getTracks().forEach(t => t.stop()); } catch (_) {}
    try {
      if (m.ctx && m.ctx.state !== 'closed') { const p = m.ctx.close(); if (p && p.catch) p.catch(() => {}); }
    } catch (_) {}
  }

  function onMicChunk(rec, chunk) {
    if (state.rec !== rec || rec.done) return;
    rec.chunks.push(new Float32Array(chunk));
    rec.samples += chunk.length;
    let sum = 0, peak = 0;
    for (let i = 0; i < chunk.length; i++) {
      const v = chunk[i];
      sum += v * v;
      const a = v < 0 ? -v : v;
      if (a > peak) peak = a;
    }
    const rms = Math.sqrt(sum / Math.max(1, chunk.length));
    rec.level = Math.max(Math.min(1, rms * 5), rec.level * 0.82);
    if (peak > rec.maxPeak) rec.maxPeak = peak;
    // 마이크가 2초 동안 거의 0만 보내면 브라우저 기본 처리(자동 이득 등)로 다시 연다
    if (rec.raw && !rec.retried && rec.samples >= 32000 && rec.maxPeak < 0.001) {
      rec.retried = true;
      rec.maxPeak = 0;
      reopenMicProcessed(rec);
    }
  }

  async function reopenMicProcessed(rec) {
    if (state.rec !== rec) return;
    const old = { stream: rec.stream, ctx: rec.ctx, node: rec.node };
    // 두 번째 마이크를 열기 전에 기존 스트림을 먼저 닫는다 (동시에 둘을 잡으면 일부 기기에서 NotReadableError)
    try { if (old.node && old.node.port) old.node.port.onmessage = null; } catch (_) {}
    try { old.stream.getTracks().forEach(t => t.stop()); } catch (_) {}
    try {
      if (old.ctx && old.ctx.state !== 'closed') { const p = old.ctx.close(); if (p && p.catch) p.catch(() => {}); }
    } catch (_) {}
    let m = null;
    try {
      const ctx = newAudioContext();
      if (ctx && ctx.state === 'suspended') { try { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } catch (_) {} }
      m = await openMic(false, chunk => onMicChunk(rec, chunk), ctx);
    } catch (e) {
      // 다시 열지 못하면 빈 녹음을 계속하지 않고 조용히 멈춘 뒤 다시 시작하도록 안내한다 (화면은 잠기지 않음)
      if (state.rec !== rec) return;
      rec.done = true;
      state.rec = null;
      state.recording = false;
      clearInterval(rec.timer);
      el.levelFill.style.transform = 'scaleX(0)';
      updateRecUI();
      setStatus('마이크 소리를 다시 열지 못했어요. ‘녹음 시작’을 다시 눌러 주세요.', 'error');
      setState('error');
      return;
    }
    if (state.rec !== rec) { closeMic(m); return; }
    rec.stream = m.stream; rec.ctx = m.ctx; rec.src = m.src; rec.node = m.node; rec.mute = m.mute; rec.raw = false;
  }

  function updateRecUI() {
    const on = state.recording;
    el.recBtn.classList.toggle('recording', on);
    el.recBtnLabel.textContent = on ? '멈추고 받아쓰기' : '녹음 시작';
    el.recBtn.setAttribute('aria-label', on ? '녹음을 멈추고 받아쓰기' : '녹음 시작');
    el.fileBtn.classList.toggle('disabled', on || state.busy);
    syncControls();
  }

  function syncControls() {
    const blocked = state.busy || !appReady;
    el.recBtn.disabled = !appReady || (state.busy && !state.recording);
    if (state.recording) el.recBtn.disabled = false;
    el.fileInput.disabled = blocked || state.recording;
    el.prefetchBtn.disabled = blocked || state.recording || state.cached[state.lang];
    el.langGroup.querySelectorAll('button').forEach(b => { b.disabled = blocked || state.recording; });
    el.transcript.readOnly = state.busy;
    refreshExport();
  }

  function refreshExport() {
    const has = !!el.transcript.value.trim();
    const blocked = state.busy || !appReady;
    el.copyBtn.disabled = !has || blocked;
    el.txtBtn.disabled = !has || blocked;
    el.srtBtn.disabled = !has || blocked;
    el.clearHist.hidden = !state.hist.length;
  }

  async function startRecording() {
    if (state.recording || state.busy) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setStatus('이 브라우저에서는 마이크를 쓸 수 없어요. 파일로 받아쓰기를 이용해 주세요.', 'error');
      return;
    }
    if (!window.isSecureContext) {
      setStatus('마이크는 HTTPS 주소에서만 쓸 수 있어요. 파일로 받아쓰기는 그대로 돼요.', 'error');
      return;
    }
    // 아이폰 Safari 대비: 클릭(사용자 제스처) 안에서 AudioContext를 먼저 만들고 resume()을 바로 시작해 둔다
    let ctx = null;
    try {
      ctx = newAudioContext();
      if (ctx && ctx.state === 'suspended') { try { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } catch (_) {} }
    } catch (_) { ctx = null; }
    try {
      const rec = { chunks: [], samples: 0, level: 0, maxPeak: 0, raw: true, retried: false, done: false, timer: 0 };
      const m = await openMic(true, chunk => onMicChunk(rec, chunk), ctx);
      rec.stream = m.stream; rec.ctx = m.ctx; rec.src = m.src; rec.node = m.node; rec.mute = m.mute; rec.raw = m.raw;
      state.rec = rec;
      state.recording = true;
      updateRecUI();
      setState('recording');
      setStatus('듣고 있어요. 다 되면 ‘멈추고 받아쓰기’를 눌러 주세요.');
      el.timer.textContent = '00:00';
      rec.timer = setInterval(() => {
        if (state.rec !== rec) return;
        el.timer.textContent = fmtClock(rec.samples / 16000);
        rec.level *= 0.9;
        el.levelFill.style.transform = `scaleX(${Math.max(0, Math.min(1, rec.level)).toFixed(3)})`;
      }, 120);
    } catch (e) {
      console.warn('마이크 열기 실패', e);
      try {
        if (ctx && ctx.state !== 'closed') { const p = ctx.close(); if (p && p.catch) p.catch(() => {}); }
      } catch (_) {}
      setStatus(micErrorText(e), 'error');
      setState('error');
      updateRecUI();
    }
  }

  function stopRecording() {
    const rec = state.rec;
    if (!rec) return;
    state.rec = null;
    state.recording = false;
    rec.done = true;
    clearInterval(rec.timer);
    closeMic(rec);
    el.levelFill.style.transform = 'scaleX(0)';
    updateRecUI();
    const n = rec.chunks.reduce((a, c) => a + c.length, 0);
    const dur = n / 16000;
    if (dur < 0.4) {
      setStatus('녹음이 너무 짧아요. 1초쯤 말하고 멈춰 주세요.', 'error');
      setState('idle');
      el.timer.textContent = '00:00';
      return;
    }
    el.timer.textContent = fmtClock(dur);
    const x = new Float32Array(n);
    let o = 0;
    for (const c of rec.chunks) { x.set(c, o); o += c.length; }
    runTranscription(x, dur, '녹음');
  }

  /* ---------------- 최근 받아쓰기 (localStorage) ---------------- */
  function loadHist() {
    try {
      const raw = localStorage.getItem(HIST_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      state.hist = Array.isArray(arr) ? arr.filter(x => x && typeof x.text === 'string' && x.id) : [];
    } catch (_) { state.hist = []; }
  }
  function trimHistory() {
    if (state.hist.length > HIST_MAX) state.hist.length = HIST_MAX;
  }
  // 저장은 임시 사본으로 시도하고, 성공했을 때만 state.hist를 바꾼다.
  // (저장 공간이 부족해도 화면에 보이던 기존 목록이 통째로 날아가지 않게)
  function saveHist() {
    let copy = state.hist.map(x => {
      const e = Object.assign({}, x);
      if (e.rawText === e.text) delete e.rawText; // 원문과 같으면 두 번 저장하지 않는다
      return e;
    });
    for (;;) {
      try {
        localStorage.setItem(HIST_KEY, JSON.stringify(copy));
        state.hist = copy;
        return;
      } catch (e) {
        if (copy.length > 1) { copy = copy.slice(0, copy.length - 1); continue; }
        break;
      }
    }
    el.saveNote.hidden = false;
    el.saveNote.textContent = '이 기기의 저장 공간이 부족해 최근 항목을 저장하지 못했어요.';
  }

  function renderHistory() {
    const list = el.histList;
    list.textContent = '';
    const items = state.hist.filter(x => state.filter === 'all' || x.tag === state.filter);
    el.histEmpty.hidden = items.length > 0;
    el.histEmpty.textContent = state.hist.length && !items.length
      ? `‘${state.filter}’ 용도의 받아쓰기가 아직 없어요.`
      : '아직 저장된 받아쓰기가 없어요. 받아쓰기를 마치면 이 기기에만 자동으로 저장돼요.';
    el.clearHist.hidden = !state.hist.length;
    for (const item of items) {
      const li = document.createElement('li');
      li.dataset.id = item.id;
      if (item.id === state.activeId) li.className = 'active';

      const load = document.createElement('button');
      load.type = 'button';
      load.className = 'load';
      const snippet = item.text.replace(/\s+/g, ' ').trim().slice(0, 70);
      load.setAttribute('aria-label', `불러오기: ${snippet}`);

      const top = document.createElement('span');
      top.className = 'top';
      if (item.tag) {
        const tg = document.createElement('span');
        tg.className = 'tag';
        tg.textContent = item.tag;
        top.appendChild(tg);
      }
      const when = document.createElement('span');
      when.textContent = fmtDate(item.at);
      top.appendChild(when);
      if (item.dur) {
        const d = document.createElement('span');
        d.textContent = fmtClock(item.dur);
        top.appendChild(d);
      }
      if (item.langLabel) {
        const lg = document.createElement('span');
        lg.textContent = item.langLabel;
        top.appendChild(lg);
      }
      const sn = document.createElement('span');
      sn.className = 'snippet';
      sn.textContent = snippet || '(빈 글)';
      load.appendChild(top);
      load.appendChild(sn);
      load.addEventListener('click', () => openHistoryItem(item.id));

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'del';
      del.textContent = '삭제';
      del.setAttribute('aria-label', `삭제: ${snippet}`);
      del.addEventListener('click', () => deleteHistoryItem(item.id));

      li.appendChild(load);
      li.appendChild(del);
      list.appendChild(li);
    }
  }

  function openHistoryItem(id) {
    if (state.busy || state.recording) return;
    const item = state.hist.find(x => x.id === id);
    if (!item) return;
    state.activeId = id;
    el.transcript.value = item.text || '';
    state.rawText = item.rawText ?? item.text ?? '';
    state.cues = Array.isArray(item.cues) ? item.cues : [];
    state.duration = item.dur || 0;
    state.tag = item.tag || null;
    updateTagUI();
    updateMeta(`${item.langLabel || '받아쓰기'} · ${fmtDurKo(item.dur || 0)} · ${fmtDate(item.at)} 저장`);
    el.saveNote.hidden = false;
    el.saveNote.textContent = '최근 받아쓰기에서 불러왔어요.';
    refreshExport();
    refreshSrtNote();
    renderHistory();
    toast('불러왔어요');
    setState('idle');
  }

  function deleteHistoryItem(id) {
    state.hist = state.hist.filter(x => x.id !== id);
    if (state.activeId === id) state.activeId = null;
    saveHist();
    renderHistory();
    refreshExport();
    toast('지웠어요');
  }

  function clearHistory() {
    if (!state.hist.length) return;
    if (!window.confirm('저장된 받아쓰기를 모두 지울까요? 되돌릴 수 없어요.')) return;
    state.hist = [];
    state.activeId = null;
    saveHist();
    renderHistory();
    refreshExport();
    toast('모두 지웠어요');
  }

  /* ---------------- 태그·언어·내보내기 ---------------- */
  function updateTagUI() {
    el.tagGroup.querySelectorAll('button').forEach(b => {
      b.setAttribute('aria-pressed', b.dataset.tag === state.tag ? 'true' : 'false');
    });
  }
  function updateFilterUI() {
    el.histFilter.querySelectorAll('button').forEach(b => {
      b.setAttribute('aria-pressed', b.dataset.filter === state.filter ? 'true' : 'false');
    });
  }
  function updateLangUI() {
    el.langGroup.querySelectorAll('button').forEach(b => {
      b.setAttribute('aria-pressed', b.dataset.lang === state.lang ? 'true' : 'false');
    });
  }

  async function refreshModelChip() {
    const koC = await isCached(PACKS.ko), enC = await isCached(PACKS.en), lidC = await isCached(LID), helpC = await isCached(HELPERS[0]);
    state.cached = { ko: koC && helpC, en: enC && helpC, auto: lidC && helpC && (koC || enC) };
    const sel = state.lang;
    let text;
    if (sel === 'ko') {
      text = state.cached.ko
        ? `한국어 모델 준비됨 · 인터넷 없이 받아쓰기 돼요`
        : `한국어 모델 ${PACKS.ko.sizeText} · 처음 한 번만 받아요`;
    } else if (sel === 'en') {
      text = state.cached.en
        ? `영어 모델 준비됨 · 인터넷 없이 받아쓰기 돼요`
        : `영어 모델 ${PACKS.en.sizeText} (러시아어·우크라이나어 포함) · 처음 한 번만`;
    } else {
      text = state.cached.auto
        ? '자동 감지 준비됨 · 언어 감지 + 받아쓰기 모델'
        : `자동 감지 · 언어 감지 ${LID.sizeText} + 고른 언어 모델`;
    }
    el.modelChip.textContent = text;
    const ready = state.cached[sel];
    el.prefetchBtn.textContent = ready ? '받아 둠 ✓' : '미리 받기';
    el.prefetchBtn.classList.toggle('ready', ready);
    el.prefetchBtn.disabled = ready || state.busy || state.recording || !appReady;
  }

  async function prefetch() {
    if (state.busy || state.recording) return;
    state.busy = true;
    syncControls();
    setState('preparing');
    try {
      await ensureWorker();
      await ensureHelpers();
      if (state.lang === 'en') await ensureModel('en');
      else if (state.lang === 'ko') await ensureModel('ko');
      else { await ensureLid(); await ensureModel('ko'); }
      setState('done');
      hideProgress();
      setStatus('모델을 다 받아 뒀어요. 이제 인터넷 없이도 받아쓰기 돼요.', 'done');
    } catch (e) {
      console.warn('미리 받기 실패', e);
      hideProgress();
      setStatus(humanError(e), 'error');
      setState('error');
    } finally {
      state.busy = false;
      syncControls();
      refreshModelChip();
    }
  }

  async function copyText() {
    const text = el.transcript.value.trim();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      toast('복사했어요');
      return;
    } catch (_) { /* 아래 대체 방법 */ }
    try {
      el.transcript.focus();
      el.transcript.select();
      const ok = document.execCommand('copy');
      toast(ok ? '복사했어요' : '복사가 안 됐어요. 글을 길게 눌러 복사해 주세요.');
    } catch (_) {
      toast('복사가 안 됐어요. 글을 길게 눌러 복사해 주세요.');
    }
  }

  function downloadText(name, text, mime) {
    const blob = new Blob([text], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  }

  function saveTxt() {
    const text = el.transcript.value.trim();
    if (!text) return;
    downloadText(`소리노트-${stamp()}.txt`, text + '\n', 'text/plain;charset=utf-8');
    toast('.txt 파일로 저장했어요');
  }

  function saveSrt() {
    const srt = buildSrtText();
    if (!srt) return;
    downloadText(`소리노트-${stamp()}.srt`, srt + '\n', 'application/x-subrip;charset=utf-8');
    toast('.srt 자막으로 저장했어요');
  }

  let editTimer = 0;
  function onTranscriptInput() {
    refreshExport();
    refreshSrtNote();
    clearTimeout(editTimer);
    editTimer = setTimeout(() => {
      if (!state.activeId) return;
      const entry = state.hist.find(x => x.id === state.activeId);
      if (!entry) return;
      entry.text = el.transcript.value;
      // 받아쓴 원문과 달라졌을 때만 원문을 함께 저장한다 (같으면 저장 공간을 아낀다)
      if (state.rawText && norm(entry.text) !== norm(state.rawText)) entry.rawText = state.rawText;
      else delete entry.rawText;
      saveHist();
      renderHistory();
    }, 250);
  }

  /* ---------------- 이벤트 연결 ---------------- */
  function bindEvents() {
    el.langGroup.addEventListener('click', ev => {
      const b = ev.target.closest('button[data-lang]');
      if (!b || b.disabled) return;
      state.lang = b.dataset.lang;
      updateLangUI();
      refreshModelChip();
    });
    el.prefetchBtn.addEventListener('click', prefetch);

    el.recBtn.addEventListener('click', () => {
      if (state.recording) stopRecording();
      else startRecording();
    });

    el.fileInput.addEventListener('change', () => {
      const f = el.fileInput.files && el.fileInput.files[0];
      if (f) handleFile(f);
    });
    document.addEventListener('dragover', ev => { ev.preventDefault(); });
    document.addEventListener('drop', ev => {
      ev.preventDefault();
      const f = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
      if (f) handleFile(f);
    });

    el.transcript.addEventListener('input', onTranscriptInput);

    el.tagGroup.addEventListener('click', ev => {
      const b = ev.target.closest('button[data-tag]');
      if (!b) return;
      const tag = b.dataset.tag;
      state.tag = state.tag === tag ? null : tag;
      updateTagUI();
      if (state.activeId) {
        const entry = state.hist.find(x => x.id === state.activeId);
        if (entry) { entry.tag = state.tag; saveHist(); renderHistory(); }
      }
    });

    el.copyBtn.addEventListener('click', copyText);
    el.txtBtn.addEventListener('click', saveTxt);
    el.srtBtn.addEventListener('click', saveSrt);

    el.histFilter.addEventListener('click', ev => {
      const b = ev.target.closest('button[data-filter]');
      if (!b) return;
      state.filter = b.dataset.filter;
      updateFilterUI();
      renderHistory();
    });
    el.clearHist.addEventListener('click', clearHistory);
  }

  /* ---------------- 시작 ---------------- */
  async function boot() {
    loadHist();
    renderHistory();
    updateTagUI();
    updateLangUI();
    updateFilterUI();
    bindEvents();

    const missing = [];
    if (typeof WebAssembly !== 'object') missing.push('WebAssembly');
    if (typeof DecompressionStream === 'undefined') missing.push('압축 풀기');
    if (missing.length) {
      setStatus(`이 브라우저에서는 받아쓰기를 쓸 수 없어요 (${missing.join(', ')} 지원 없음). Chrome이나 Safari 최신 버전으로 열어 주세요.`, 'error');
      setState('error');
      syncControls();
      return;
    }
    appReady = true;
    setState('idle');
    syncControls();
    setStatus('녹음 시작을 누르거나, 받아쓸 파일을 골라 주세요.');
    refreshModelChip();
    // 엔진(약 0.9 MB, 이 저장소 안)을 미리 열어 둔다 — 모델은 처음 쓸 때만 받는다
    ensureWorker().catch(e => console.warn(e));
    // 화면 파일을 저장해 두어 인터넷이 끊긴 곳에서도 다시 열 수 있게 한다(sw.js)
    if ('serviceWorker' in navigator && window.isSecureContext) {
      navigator.serviceWorker.register('sw.js').catch(e => console.warn('서비스 워커 등록 실패', e));
    }
  }

  boot();
})();
