// Takes the singing out of a clip. Runs in a worker, on the player's own device.
// The model is the vocals half of Spleeter by Deezer. It says how loud the voice is in every
// slice of time and pitch, and that share is then removed from the original.
import * as ort from './ort.wasm.min.mjs';

const here = new URL('.', import.meta.url).href;
ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = here;

// The runtime reserves 4 GB of memory before it starts. Safari refuses that on many iPads and iPhones, and a tenth is plenty.
const Memory = WebAssembly.Memory;
WebAssembly.Memory = function (wanted) {
  for (const megabytes of [1024, 512, 384]) {
    try { return new Memory({ ...wanted, maximum: Math.min(wanted.maximum ?? 65536, megabytes * 16) }); } catch { /* try a smaller one */ }
  }
  return new Memory({ ...wanted, maximum: 256 * 16 });
};

const N = 4096, HOP = 1024, BINS = 1024, SPAN = 512; // the sizes the model was trained on
const cos = new Float64Array(N / 2), sin = new Float64Array(N / 2), win = new Float64Array(N), flip = new Uint16Array(N);
for (let i = 0; i < N / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / N); sin[i] = Math.sin(2 * Math.PI * i / N); }
for (let i = 0; i < N; i++) { win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N); flip[i] = (flip[i >> 1] >> 1) | (i & 1 ? N / 2 : 0); }
function fft(re, im) {
  for (let i = 0; i < N; i++) { const j = flip[i]; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let size = 2; size <= N; size *= 2) {
    const half = size / 2, step = N / size;
    for (let i = 0; i < N; i += size) for (let k = 0; k < half; k++) {
      const a = i + k, b = a + half, c = cos[k * step], s = -sin[k * step];
      const x = re[b] * c - im[b] * s, y = re[b] * s + im[b] * c;
      re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y;
    }
  }
}

// Kept in the browser after the first time. The page hears how far the download is.
const sizes = { 'ort-wasm-simd-threaded.wasm': 14848852, 'vocals.fp16.onnx': 19681017 }, got = {};
async function file(name) {
  const url = here + name, store = await globalThis.caches?.open('vocals-1').catch(() => null);
  const kept = await store?.match(url).catch(() => null);
  if (kept) { const data = await kept.arrayBuffer(); if (data.byteLength === sizes[name]) return data; }
  const res = await fetch(url);
  if (!res.ok) throw new Error(res.status);
  const data = new Uint8Array(sizes[name]), reader = res.body.getReader();
  let at = 0;
  for (let part; !(part = await reader.read()).done; at += part.value.length) {
    data.set(part.value, at);
    got[name] = at + part.value.length;
    postMessage({ progress: Object.values(got).reduce((a, b) => a + b) / Object.values(sizes).reduce((a, b) => a + b) });
  }
  if (at !== sizes[name]) throw new Error('Incomplete');
  await store?.put(url, new Response(data)).catch(() => {});
  return data.buffer;
}

let session;
async function model() {
  const [runtime, net] = await Promise.all(Object.keys(sizes).map(file));
  ort.env.wasm.wasmBinary = runtime;
  postMessage({ working: true });
  return ort.InferenceSession.create(new Uint8Array(net), { enableCpuMemArena: false, enableMemPattern: false });
}

async function instrumental(left, right) {
  session ??= model();
  session.catch(() => { session = null; });
  const net = await session;
  postMessage({ working: true });
  const length = left.length, frames = Math.ceil(length / HOP) + 1;
  const out = [new Float32Array(length), new Float32Array(length)];
  const re = new Float64Array(N), im = new Float64Array(N);
  // Both channels go through one transform: left as the real part, right as the imaginary part.
  const read = frame => {
    const start = frame * HOP - N / 2;
    for (let i = 0; i < N; i++) { const at = start + i, inside = at >= 0 && at < length; re[i] = inside ? left[at] * win[i] : 0; im[i] = inside ? right[at] * win[i] : 0; }
    fft(re, im);
  };
  for (let from = 0; from < frames; from += SPAN) {
    const count = Math.min(SPAN, frames - from), loud = new Float32Array(2 * SPAN * BINS);
    for (let t = 0; t < count; t++) {
      read(from + t);
      for (let k = 0; k < BINS; k++) {
        const m = (N - k) % N, i = t * BINS + k;
        loud[i] = Math.hypot(re[k] + re[m], im[k] - im[m]) / 2;
        loud[SPAN * BINS + i] = Math.hypot(im[k] + im[m], re[m] - re[k]) / 2;
      }
    }
    const input = new ort.Tensor('float32', loud, [2, 1, SPAN, BINS]);
    const { y } = await net.run({ x: input }), voice = y.data;
    const keep = i => Math.max(0, 1 - voice[i] / (loud[i] + 1e-9)) ** 2;
    for (let t = 0; t < count; t++) {
      read(from + t);
      for (let k = 0; k <= N / 2; k++) {
        const m = (N - k) % N, i = t * BINS + Math.min(k, BINS - 1), a = keep(i), b = keep(SPAN * BINS + i);
        const lr = (re[k] + re[m]) / 2 * a, li = (im[k] - im[m]) / 2 * a, rr = (im[k] + im[m]) / 2 * b, ri = (re[m] - re[k]) / 2 * b;
        re[k] = lr - ri; im[k] = li + rr;
        if (m !== k) { re[m] = lr + ri; im[m] = rr - li; }
      }
      // Swapping the two parts runs the transform the other way.
      fft(im, re);
      const start = (from + t) * HOP - N / 2;
      for (let i = 0; i < N; i++) { const at = start + i; if (at >= 0 && at < length) { out[0][at] += re[i] * win[i] / N / 1.5; out[1][at] += im[i] * win[i] / N / 1.5; } }
    }
    y.dispose();
  }
  let before = 0, after = 0, top = 0;
  for (let i = 0; i < length; i++) {
    before += left[i] ** 2 + right[i] ** 2;
    after += out[0][i] ** 2 + out[1][i] ** 2;
    top = Math.max(top, Math.abs(out[0][i]), Math.abs(out[1][i]));
  }
  // Bring what is left back up to a normal volume.
  const louder = Math.min(Math.sqrt(before / (after || 1)), 2.5, 0.98 / (top || 1));
  if (louder > 1) for (const c of out) for (let i = 0; i < length; i++) c[i] *= louder;
  return out;
}

onmessage = async ({ data: { id, left, right } }) => {
  try { const channels = await instrumental(left, right); postMessage({ id, channels }, channels.map(c => c.buffer)); }
  catch (error) { postMessage({ id, error: String(error) }); }
};
postMessage({ ready: true });
