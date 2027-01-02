/* 소리노트 받아쓰기 작업자(Worker)
 *
 * TinyASR(https://github.com/dkaraush/tinyasr, Apache-2.0)의 WebAssembly 빌드를 실행한다.
 * 음성·글은 모두 이 작업자 안(즉 사용자 기기 안)에서만 처리하고, 밖으로 보내는 것은 없다.
 * 구조는 TinyASR 저장소의 web/index.html(작업자 부분)을 한국어 앱에 맞게 줄이고 고친 것이다.
 * 자세한 출처는 LICENSE-UPSTREAM.txt 참고.
 */
'use strict';

let ex = null;          // tinyasr wasm exports (single-threaded SIMD build)
let MEM = null;         // ex.memory
let wasmBytes = null;   // kept to build a second instance for tinylid
let vad = null;         // Uint8Array (silero_vad.onnx, unpacked)
let para = null;        // Uint8Array (tinypar.tpar, unpacked) or null
const models = Object.create(null); // file name -> tinyasr_models pointer

// Greedy beam (1): the WebAssembly demo also uses this; beam 4 is about 20% slower.
const BEAM = 1;
const CHUNK = 80000; // 5 seconds of 16 kHz audio per push

const mem = () => new Uint8Array(MEM.buffer);
const now = () => performance.now() / 1000;

function str(p) {
  if (!p) return null;
  const m = mem();
  let e = p;
  while (m[e]) e++;
  return new TextDecoder().decode(m.slice(p, e));
}
function put(bytes) {
  const p = ex.tinyasr_alloc(bytes.length);
  mem().set(bytes, p);
  return [p, bytes.length];
}
function cstr(s) {
  return put(new TextEncoder().encode(s + '\0'));
}
function free([p, n]) {
  ex.tinyasr_dealloc(p, n);
}
function withPcm(a, fn) {
  const p = ex.tinyasr_alloc(a.length * 4);
  new Float32Array(MEM.buffer, p, a.length).set(a);
  try {
    return fn(p);
  } finally {
    ex.tinyasr_dealloc(p, a.length * 4);
  }
}
function create(make, lang) {
  const l = cstr(lang || '');
  const err = ex.tinyasr_alloc(512);
  mem()[err] = 0;
  const p = make(l[0], err, 512);
  const e = str(err);
  free(l);
  ex.tinyasr_dealloc(err, 512);
  if (!p) throw new Error(e || '받아쓰기를 시작하지 못했어요');
  return p;
}

function loadModel(file, buf) {
  if (models[file]) return 0;
  const t0 = performance.now();
  const a = put(new Uint8Array(buf));
  const v = put(vad);
  const err = ex.tinyasr_alloc(256);
  mem()[err] = 0;
  const m = ex.tinyasr_load(a[0], a[1], v[0], v[1], err, 256);
  free(a);
  free(v);
  const e = str(err);
  ex.tinyasr_dealloc(err, 256);
  if (!m) throw new Error(e || '모델을 불러오지 못했어요');
  if (para) {
    const pb = put(para);
    const pe = ex.tinyasr_alloc(256);
    let ok = 0;
    try {
      ok = ex.tinyasr_set_para(m, pb[0], pb[1], pe, 256);
    } catch (_) {
      ok = 0;
    }
    free(pb);
    ex.tinyasr_dealloc(pe, 256);
    if (!ok) console.warn('tinypar를 쓰지 못했습니다. 문단 나누기 없이 계속합니다.');
  }
  models[file] = m;
  return performance.now() - t0;
}

function transcribe(id, file, lang, x, duration) {
  const M = models[file];
  if (!M) throw new Error('모델이 아직 준비되지 않았어요');
  const totalSec = duration > 0 ? duration : x.length / 16000;
  const f = create((l, err, n) => ex.tinyasr_file_new(M, l, BEAM, err, n), lang);
  const t0 = performance.now();
  let lastShown = -1;
  const drain = () => {
    for (let r; (r = ex.tinyasr_file_next(f));) {
      postMessage({ type: 'words', id, words: JSON.parse(str(r)) });
    }
    const pos = ex.tinyasr_file_position(f);
    const done = pos > 0 && totalSec > 0 ? Math.max(0, Math.min(1, pos / totalSec)) : 0;
    const pct = Math.floor(done * 100);
    if (pct !== lastShown) {
      lastShown = pct;
      postMessage({ type: 'progress', id, done, lang: str(ex.tinyasr_file_lang(f)) || lang });
    }
  };
  try {
    for (let off = 0; off < x.length; off += CHUNK) {
      const ch = x.subarray(off, Math.min(off + CHUNK, x.length));
      withPcm(ch, p => ex.tinyasr_file_push(f, p, ch.length));
      drain();
    }
    ex.tinyasr_file_finish(f);
    drain();
    const langOut = str(ex.tinyasr_file_lang(f)) || lang;
    const ms = performance.now() - t0;
    postMessage({ type: 'done', id, lang: langOut, ms, rtf: ms / 1000 / totalSec });
  } finally {
    ex.tinyasr_file_free(f);
  }
}

/* ---- tinylid (자동 언어 감지) ---- */
let lid = null; // { lx, h, n, langs }

function lidInit(modelBuf) {
  if (lid) return lid.langs;
  const lx = new WebAssembly.Instance(new WebAssembly.Module(wasmBytes), { env: { now } }).exports;
  const b = new Uint8Array(modelBuf);
  const p = lx.tinylid_alloc(b.length);
  new Uint8Array(lx.memory.buffer).set(b, p);
  const h = lx.tinylid_load(p, b.length);
  lx.tinylid_dealloc(p, b.length);
  if (!h) throw new Error('언어 감지 모델을 불러오지 못했어요');
  if (vad) {
    const vp = lx.tinylid_alloc(vad.length);
    new Uint8Array(lx.memory.buffer).set(vad, vp);
    try {
      lx.tinylid_set_vad(h, vp, vad.length);
    } catch (_) {}
    lx.tinylid_dealloc(vp, vad.length);
  }
  const n = lx.tinylid_num_languages(h);
  const langs = [];
  for (let i = 0; i < n; i++) {
    const q = lx.tinylid_language(h, i);
    const m = new Uint8Array(lx.memory.buffer);
    let e = q;
    while (m[e]) e++;
    langs.push(new TextDecoder().decode(m.slice(q, e)));
  }
  lid = { lx, h, n, langs };
  return langs;
}

function lidDetect(x) {
  if (!lid) throw new Error('언어 감지 모델이 준비되지 않았어요');
  const { lx, h, n, langs } = lid;
  const bytes = x.length * 4;
  const pcm = lx.tinylid_alloc(bytes);
  const sp = lx.tinylid_alloc(bytes);
  let probs = null;
  try {
    new Float32Array(lx.memory.buffer, pcm, x.length).set(x);
    let m = -1;
    try {
      m = Number(lx.tinylid_speech(h, pcm, x.length, sp));
    } catch (_) {
      m = -1;
    }
    if (m > 0) {
      const out = lx.tinylid_alloc(n * 4);
      const rc = lx.tinylid_predict(h, sp, m, 16000, 0, out);
      if (rc === 0) probs = Array.from(new Float32Array(lx.memory.buffer, out, n));
      lx.tinylid_dealloc(out, n * 4);
    }
  } finally {
    lx.tinylid_dealloc(pcm, bytes);
    lx.tinylid_dealloc(sp, bytes);
  }
  return { probs, langs };
}

onmessage = async ev => {
  const m = ev.data;
  const id = m.id;
  try {
    if (m.type === 'init') {
      wasmBytes = new Uint8Array(m.wasm);
      ex = new WebAssembly.Instance(new WebAssembly.Module(wasmBytes), { env: { now } }).exports;
      MEM = ex.memory;
      postMessage({ type: 'inited', id, version: typeof ex.tinyasr_version === 'function' ? ex.tinyasr_version() : null });
    } else if (m.type === 'helpers') {
      vad = new Uint8Array(m.vad);
      para = m.para ? new Uint8Array(m.para) : null;
      postMessage({ type: 'helpersReady', id });
    } else if (m.type === 'model') {
      const ms = loadModel(m.file, m.buf);
      postMessage({ type: 'loaded', id, file: m.file, ms });
    } else if (m.type === 'transcribe') {
      transcribe(id, m.file, m.lang, new Float32Array(m.x), m.duration);
    } else if (m.type === 'lidinit') {
      const langs = lidInit(m.model);
      postMessage({ type: 'lidready', id, langs });
    } else if (m.type === 'detect') {
      const r = lidDetect(new Float32Array(m.x));
      postMessage({ type: 'detect', id, probs: r.probs, langs: r.langs });
    } else {
      postMessage({ type: 'error', id, message: '알 수 없는 요청: ' + m.type });
    }
  } catch (err) {
    postMessage({ type: 'error', id, message: String((err && err.message) || err) });
  }
};
