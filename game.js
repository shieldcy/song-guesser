'use strict';
const CLIPS = [0.3, 1, 2, 4, 10, 15];
const TRIES = CLIPS.length;
const BARS = 14;
const KEY = 'never-twice';

const $ = id => document.getElementById(id);
const NON_ALBUM = 'Non-album songs';
const FIRST = 'twenty-one-pilots';
const MIXED = 'mixed';
const BANDS = [...ARTISTS, { id: MIXED, name: 'Mixed', various: true, covers: ARTISTS.slice(0, 4).map(a => a.cover) }];
const bandName = id => BANDS.find(b => b.id === id).name;
// accent: buttons, waveform and highlights. glow: the second, softer background color.
const LOOK = {
  'twenty-one-pilots': { accent: '#ec4333', glow: '#ec4333' },
  'imagine-dragons': { accent: '#f0a03c', glow: '#3b6ea5' },
  'taylor-swift': { accent: '#eba3c6', glow: '#8d7fd1' },
  'nothing-but-thieves': { accent: '#3fc4b8', glow: '#2a6f8f' },
  'coldplay': { accent: '#63a8f5', glow: '#c46bb5' },
  'bts': { accent: '#b18cf5', glow: '#6b5bd6' },
  'alternative-rock': { accent: '#cfc46a', glow: '#5c7f8a' },
  [MIXED]: { accent: '#efe9e6', glow: '#7a6fd0' },
};
let accent = LOOK[MIXED].accent;
const performer = song => song.by ?? bandName(song.artist);
const various = () => !!BANDS.find(b => b.id === state.band).various;
const byId = new Map(SONGS.map(s => [s.id, s]));
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const norm = s => s.toLowerCase().normalize('NFD').replace(/&/g, 'and').replace(/\$/g, 's').replace(/[^\p{L}\p{N}]/gu, '');

/* ---------- Saved history ----------
   played: songs out of the pile, id -> tries needed (0 = missed), shared by every band and Mixed
   rounds: the open round of each band
   log:    every finished round, kept when the pile is reset, used for stats */

const blank = () => ({ played: {}, log: [], rounds: {}, band: null, seenHelp: false });
let canStore = true;
function read() {
  try {
    const { daily, endless, mode, ...saved } = JSON.parse(localStorage.getItem(KEY)) ?? {};
    const s = { ...blank(), ...saved };
    // Saved before there was a choice of band, and before Daily was dropped.
    if (daily || endless) { s.rounds[FIRST] ??= endless; s.band ??= FIRST; }
    for (const [band, round] of Object.entries(s.rounds)) {
      if (round && 'endless' in round) s.rounds[band] = round.endless;
      if (!s.rounds[band]) delete s.rounds[band];
    }
    if (!BANDS.some(b => b.id === s.band)) s.band = null;
    return s;
  } catch { return blank(); }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); canStore = true; }
  catch { canStore = false; }
  $('storageWarning').hidden = canStore;
}
let state = read();

/* ---------- Choosing songs ---------- */

const pools = Object.fromEntries(BANDS.map(b => [b.id, SONGS.filter(s => b.id === MIXED || s.artist === b.id || b.also?.includes(s.id))]));
const pool = (band = state.band) => pools[band];
const unplayed = band => pool(band).map(s => s.id).filter(id => !(id in state.played));
const open = round => round && !round.done && byId.has(round.id) && !(round.id in state.played) ? round.id : null;
const openRounds = () => Object.entries(state.rounds).filter(([, round]) => open(round)).map(([band, round]) => ({ band, id: round.id }));

function pick() {
  const busy = new Set(openRounds().map(r => r.id));
  let from = unplayed().filter(id => !busy.has(id));
  if (!from.length) return null;
  if (state.band === MIXED) {
    // Pick the band first, so big catalogues don't crowd out small ones.
    const artists = [...new Set(from.map(id => byId.get(id).artist))];
    const artist = artists[Math.floor(Math.random() * artists.length)];
    from = from.filter(id => byId.get(id).artist === artist);
  }
  return { id: from[Math.floor(Math.random() * from.length)], guesses: [], done: false, won: false };
}

let view = 'game';
function show(next) {
  view = next;
  for (const name of ['bands', 'game', 'songs']) $(`${name}View`).hidden = view !== name;
  $('strip').hidden = view === 'bands';
  paint(view === 'bands' ? null : state.band);
  for (const b of document.querySelectorAll('nav button')) b.dataset.view === view ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  for (const b of $('strip').children) b.dataset.band === state.band ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current');
  slide();
}

// Moves the glass highlight under the current menu item, and the current band into view.
function slide() {
  const now = document.querySelector('nav [aria-current]'), pill = $('pill');
  if (now) { pill.style.width = `${now.offsetWidth}px`; pill.style.translate = `${now.offsetLeft}px`; }
  const band = $('strip').querySelector('[aria-current]');
  if (band) $('strip').scrollTo({ left: band.offsetLeft - ($('strip').clientWidth - band.offsetWidth) / 2, behavior: 'smooth' });
}

const round = () => state.rounds[state.band] ?? null;
const isCurrent = r => r && byId.has(r.id) && (r.done || !(r.id in state.played));

function deal(next = false) {
  stop();
  if (!state.band) return showBands();
  if (next || !isCurrent(round())) {
    delete state.rounds[state.band];
    const fresh = pick();
    if (fresh) state.rounds[state.band] = fresh;
  }
  save();
  field.value = '';
  chosen = null;
  closeOptions();
  show('game');
  render();
  if (round()) loadAudio();
}

function openBand(band) {
  stop();
  state.band = band;
  deal();
  if (!state.seenHelp) { state.seenHelp = true; save(); $('help').showModal(); }
}

const cover = (b, size) => `<span class="cover${b.covers ? ' four' : ''}">${(b.covers ?? [b.cover]).map(art => `<img src="${esc(art.replace('400x400', b.covers ? '200x200' : size))}" alt="">`).join('')}</span>`;

function showBands() {
  stop();
  $('bandList').innerHTML = BANDS.map(b => {
    const all = pool(b.id).length, done = all - unplayed(b.id).length;
    return `<button data-band="${b.id}" style="--accent: ${LOOK[b.id].accent}">${cover(b, '400x400')}<strong>${esc(b.name)}</strong><span class="n">${done}/${all} played</span><span class="meter"><i style="width:${done / all * 100}%"></i></span></button>`;
  }).join('');
  show('bands');
  scrollTo(0, 0);
}

function showSongs() {
  if (!state.band) return showBands();
  stop();
  renderSongs();
  show('songs');
}

/* ---------- Background ----------
   One faint drawing and a soft glow per band, faded in behind the page. */

function paint(band) {
  const wrap = $('backdrop'), key = band ?? 'none';
  if (wrap.dataset.band === key) return;
  wrap.dataset.band = key;
  for (const old of wrap.children) { old.classList.remove('on'); setTimeout(() => old.remove(), 900); }
  const layer = document.createElement('div');
  const look = LOOK[band ?? MIXED];
  accent = look.accent;
  document.documentElement.style.setProperty('--accent', accent);
  $('logo').innerHTML = glyph(band ?? MIXED, 3);
  layer.dataset.look = key;
  layer.style.setProperty('--tint', look.accent);
  layer.style.setProperty('--glow', look.glow);
  if (band) layer.innerHTML = `<svg viewBox="0 0 600 600"><use href="#bg-${band}"/></svg>`;
  wrap.append(layer);
  layer.offsetWidth;
  layer.classList.add('on');
}

/* ---------- Audio ----------
   Clips are cut from decoded samples, so 0.3 s really is 0.3 s. */

let ctx, source, clip = null, clipId = null, startedAt = 0, frame = 0, failed = false;
const cache = new Map();

// Loaded as a script, because Apple doesn't always allow this address to be fetched.
function lookup(query) {
  return new Promise((resolve, reject) => {
    const name = `lookup${Math.random().toString(36).slice(2)}`, tag = document.createElement('script');
    const end = (settle, value) => { clearTimeout(timer); tag.remove(); window[name] = () => {}; settle(value); };
    const timer = setTimeout(end, 15000, reject, new Error('Timed out'));
    window[name] = data => end(resolve, data);
    tag.onerror = () => end(reject, new Error('No answer'));
    tag.src = `https://itunes.apple.com/lookup?${query}&callback=${name}`;
    document.head.append(tag);
  });
}

async function fetchClip(song) {
  const get = async url => {
    const res = await fetch(url);
    if (!res.ok) throw new Error(res.status);
    return res.arrayBuffer();
  };
  let data;
  try { data = await get(song.url).catch(() => get(song.url)); }
  catch {
    // Apple sometimes moves previews: ask for the current address.
    const { results } = await lookup(`id=${song.track}&country=${song.country ?? 'us'}`);
    data = await get(results[0].previewUrl);
  }
  // Older Safari versions refuse to decode files labelled "M4A ", so call it plain MP4.
  const header = new Uint8Array(data, 0, 12);
  if (String.fromCharCode(...header.subarray(4)) === 'ftypM4A ') header.set([0x6d, 0x70, 0x34, 0x32], 8);
  const buffer = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(data);
  return { buffer, offset: firstSound(buffer) };
}

function firstSound(buffer) {
  const samples = buffer.getChannelData(0);
  const limit = Math.min(samples.length, buffer.sampleRate * 3);
  const size = Math.round(buffer.sampleRate * 0.02);
  for (let i = 0; i + size < limit; i += size) {
    let sum = 0;
    for (let j = i; j < i + size; j++) sum += samples[j] ** 2;
    if (Math.sqrt(sum / size) > 0.015) return i / buffer.sampleRate;
  }
  return 0;
}

async function loadAudio() {
  const { id } = round();
  clip = null; clipId = id; failed = false;
  renderPlayer();
  if (!cache.has(id)) {
    const job = fetchClip(byId.get(id));
    job.catch(() => cache.delete(id));
    cache.set(id, job);
    if (cache.size > 4) cache.delete(cache.keys().next().value);
  }
  try {
    const loaded = await cache.get(id);
    if (clipId === id) clip = loaded;
  } catch { if (clipId === id) failed = true; }
  if (clipId === id) renderPlayer();
}

const level = () => Math.min(round().guesses.length, TRIES - 1);
const fullLength = () => clip.buffer.duration - clip.offset;
const limit = () => round().done ? fullLength() : CLIPS[level()];

async function play() {
  if (failed) return loadAudio();
  if (source) return stop();
  if (!clip) return;
  if (!ctx) {
    // Keeps iPhones audible when the ringer switch is off.
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
    ctx = new AudioContext();
  }
  const asked = clip;
  await ctx.resume();
  if (clip !== asked || source) return;
  const length = Math.min(limit(), fullLength());
  const gain = ctx.createGain();
  source = ctx.createBufferSource();
  source.buffer = clip.buffer;
  source.connect(gain).connect(ctx.destination);
  startedAt = ctx.currentTime + 0.1;
  gain.gain.setValueAtTime(1, startedAt + length - 0.004);
  gain.gain.linearRampToValueAtTime(0, startedAt + length);
  source.start(startedAt, clip.offset, length);
  source.onended = stop;
  renderPlayer();
  tick();
}

function stop() {
  if (!source) return;
  const old = source;
  source = null;
  old.onended = null;
  old.stop();
  cancelAnimationFrame(frame);
  if (round()) renderPlayer();
}

function tick() {
  drawWave(Math.max(0, ctx.currentTime - startedAt - (ctx.outputLatency || 0)));
  frame = requestAnimationFrame(tick);
}

/* ---------- Waveform ----------
   While guessing, each try gets an equal sixth so the 0.3 s clip is visible.
   Afterwards the whole preview is drawn to scale. */

function barTimes() {
  const total = TRIES * BARS;
  if (round().done && clip) {
    const step = fullLength() / total;
    return Array.from({ length: total }, (_, i) => [i * step, (i + 1) * step]);
  }
  return CLIPS.flatMap((end, i) => {
    const start = CLIPS[i - 1] ?? 0, step = (end - start) / BARS;
    return Array.from({ length: BARS }, (_, b) => [start + b * step, start + (b + 1) * step]);
  });
}

function peak([from, to]) {
  const { buffer, offset } = clip, samples = buffer.getChannelData(0), rate = buffer.sampleRate;
  const a = Math.floor((offset + from) * rate), b = Math.min(samples.length, Math.ceil((offset + to) * rate));
  const step = Math.max(1, Math.floor((b - a) / 400));
  let max = 0;
  for (let i = a; i < b; i += step) max = Math.max(max, Math.abs(samples[i]));
  return max;
}

const calm = matchMedia('(prefers-reduced-motion: reduce)');
let peaks = { key: '', bars: [] }, growing = 0;
function drawWave(time = null) {
  const canvas = $('wave'), g = canvas.getContext('2d');
  const w = canvas.clientWidth, h = canvas.clientHeight, dpr = devicePixelRatio || 1;
  if (!w) return;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  }
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);

  const key = `${clip ? clipId : ''}|${round().done}|${level()}`;
  if (peaks.key !== key) {
    const heard = clip ? limit() : 0;
    const bars = barTimes().map(t => ({ t, heard: t[1] <= heard + 1e-6 }));
    for (const b of bars) b.peak = b.heard ? peak(b.t) : 0;
    const top = Math.max(0.05, ...bars.map(b => b.peak));
    for (const b of bars) b.peak /= top;
    // New bars grow in. Bars that were already there stay put.
    const old = peaks.id === clipId && !round().done ? peaks.bars.filter(b => b.heard).length : 0;
    peaks = { key, bars, id: clipId, old, at: performance.now() };
  }
  const age = calm.matches ? 1e4 : performance.now() - peaks.at;
  const grown = i => i < peaks.old ? 1 : 1 - (1 - Math.min(1, Math.max(0, (age - (i - peaks.old) * 6) / 420))) ** 3;
  const slot = w / peaks.bars.length, bar = Math.max(1.5, slot * 0.62);
  peaks.bars.forEach(({ t, heard, peak }, i) => {
    const tall = heard ? Math.max(4, peak * h * grown(i)) : 4;
    g.fillStyle = !heard ? '#3a3636' : time === null || time >= t[0] ? accent : '#77706f';
    g.beginPath();
    g.roundRect(i * slot + (slot - bar) / 2, (h - tall) / 2, bar, tall, bar / 2);
    g.fill();
  });
  cancelAnimationFrame(growing);
  if (time === null && age < 1100) growing = requestAnimationFrame(() => { if (round() && !source) drawWave(); });
}

/* ---------- Screen ---------- */

// Each band has its own symbol for the six tries. It gains detail as the clip gets longer.
function glyph(band, i) {
  const line = d => `<path d="${d}"/>`, ring = r => `<circle cx="20" cy="20" r="${r}"/>`;
  const at = (r, turn) => `${(20 + r * Math.sin(turn * 2 * Math.PI)).toFixed(1)} ${(20 - r * Math.cos(turn * 2 * Math.PI)).toFixed(1)}`;
  const times = (n, f) => Array.from({ length: n }, (_, k) => f(k)).join('');
  const draw = {
    'twenty-one-pilots': () => `<use href="#c${i}"/>`,
    'imagine-dragons': () => ring(6) + line(times(6 + i * 2, k => `M${at(10, k / (6 + i * 2))}L${at(k % 2 ? 15 : 18.5, k / (6 + i * 2))}`)),
    'taylor-swift': () => line(times(4 + i, k => `${k ? '' : `M${at(18.5, 0)}`}Q${at(4 + i, (k + 0.5) / (4 + i))} ${at(18.5, (k + 1) / (4 + i))}`) + 'Z'),
    'nothing-but-thieves': () => line(times(6, k => { const h = k <= i ? [14, 24, 18, 32, 22, 28][k] : 5; return `M${5 + k * 6} ${20 - h / 2}v${h}`; })),
    'coldplay': () => ring(9) + `<ellipse cx="20" cy="20" rx="18.5" ry="6" transform="rotate(${i * 30 - 25} 20 20)"/>`,
    'bts': () => ring(18) + `<g clip-path="url(#disc)">${line(times(i + 1, k => `M0 ${(20 + (k - i / 2) * 5.4).toFixed(1)}q5-5 10 0t10 0 10 0 10 0`))}</g>`,
    'alternative-rock': () => line('M20 37C14 33 4 19 4 11 4 5 12 3 20 3s16 2 16 8c0 8-10 22-16 26z') + line(times(i, k => { const y = 9 + k * 5, half = [13, 12.5, 10, 7, 3.5][k]; return `M${20 - half} ${y}h${half * 2}`; })),
    [MIXED]: () => times(i + 1, k => ring(18 - k * 3)),
  };
  return `<svg class="glyph" viewBox="0 0 40 40" aria-hidden="true">${draw[band]()}</svg>`;
}

const verdictOf = (guess, answer) => {
  if (guess === null) return 'skip';
  if (guess === answer.id) return 'right';
  const song = byId.get(guess);
  if (!song || performer(song) !== performer(answer)) return 'wrong';
  if (song.album === answer.album && song.album !== NON_ALBUM) return 'album';
  return various() ? 'artist' : 'wrong';
};
const WORDS = { right: 'Correct', album: 'Right album', artist: 'Right artist', wrong: 'Wrong', skip: '' };
const seconds = n => `${n} ${n === 1 ? 'second' : 'seconds'}`;

let latest = -1;
function render() {
  const r = round(), left = unplayed().length, all = pool().length;
  $('count').textContent = `${all - left}/${all}`;
  $('meter').style.width = `${(1 - left / all) * 100}%`;
  $('game').hidden = !r;
  $('empty').hidden = !!r;
  if (!r) return renderEmpty(left);

  const answer = byId.get(r.id), marks = r.guesses.map(g => verdictOf(g, answer));
  $('tries').innerHTML = CLIPS.map((c, i) =>
    `<li class="${marks[i] ?? (i === marks.length && !r.done ? 'now' : '')}${i === latest ? ' new' : ''}">${glyph(state.band, i)}${c}s</li>`).join('');
  $('guesses').innerHTML = CLIPS.map((_, i) => {
    if (i >= marks.length) return `<li><span class="num">${i + 1}</span></li>`;
    const guess = r.guesses[i];
    return `<li class="done${i === latest ? ' new' : ''}"><i class="sq ${marks[i]}"></i><b>${guess === null ? 'Skipped' : esc(byId.get(guess)?.name ?? guess)}</b><span>${WORDS[marks[i]]}</span></li>`;
  }).join('');
  $('form').hidden = r.done;
  const n = r.guesses.length;
  $('skip').textContent = n >= TRIES - 1 ? 'Give up' : `Skip, +${+(CLIPS[n + 1] - CLIPS[n]).toFixed(1)}s`;
  $('result').hidden = !r.done;
  if (r.done) renderResult(r, answer, marks, left);
  latest = -1;
  renderPlayer();
}

function renderPlayer() {
  const r = round();
  if (!r) return;
  $('play').disabled = !clip && !failed;
  $('play').classList.toggle('on', !!source);
  $('play').setAttribute('aria-label', failed ? 'Try loading again' : source ? 'Stop' : 'Play clip');
  $('playIcon').setAttribute('d', source ? 'M6 5h4v14H6zM14 5h4v14h-4z' : 'M7 4l13 8-13 8z');
  $('status').textContent = failed ? "The clip didn't load. Check your connection and press play to try again."
    : !clip ? 'Loading the clip…'
    : r.done ? 'Play the whole preview'
    : `Try ${r.guesses.length + 1} of ${TRIES}. You can hear ${seconds(CLIPS[level()])}.`;
  if (!source) drawWave();
}

function renderResult(r, song, marks, left) {
  const n = r.guesses.length;
  const verdict = !r.won ? 'Missed it.' : n === 1 ? 'Got it from 0.3 seconds.' : `Got it in ${n} tries.`;
  $('result').innerHTML = `
    <img src="${esc(song.art)}" alt="Cover of ${esc(song.album)}">
    <div><p class="verdict">${verdict}</p><h2>${esc(song.name)}</h2><p>${various() ? `${esc(performer(song))}<br>` : ''}${song.album === NON_ALBUM ? 'Non-album song' : esc(song.album)}, ${song.year}</p></div>
    <div class="extra">
      <div class="row">
        <button class="solid" id="next">${left ? 'Next song' : 'Continue'}</button>
        <button id="share">Copy result</button>
        <a href="${esc(song.link)}" target="_blank" rel="noopener">Apple Music</a>
      </div>
      <p class="note">${left ? `${left} ${left === 1 ? 'song' : 'songs'} left before anything repeats.` : 'That was the last one.'}</p>
    </div>`;
  $('next').onclick = () => deal(true);
  $('share').onclick = async e => {
    const icons = { right: '🟩', album: '🟨', artist: '🟦', wrong: '🟥', skip: '⬛' };
    const grid = marks.map(m => icons[m]).join('') + '⬜'.repeat(TRIES - marks.length);
    const site = location.protocol === 'https:' ? `\n${location.origin}${location.pathname}` : '';
    try {
      await navigator.clipboard.writeText(`Song Guesser, ${bandName(state.band)}\n${grid} ${r.won ? n : 'X'}/${TRIES}${site}`);
      e.target.textContent = 'Copied';
    } catch { e.target.textContent = "Couldn't copy"; }
  };
}

function renderEmpty(left) {
  if (left) {
    const ids = new Set(unplayed());
    const { band } = openRounds().find(r => ids.has(r.id)), place = esc(bandName(band));
    $('empty').innerHTML = `<h2>${left === 1 ? 'One song left' : `${left} songs left`}</h2><p>${left === 1 ? "It's" : 'The next one is'} waiting for you in ${place}.</p><button class="solid">Go to ${place}</button>`;
    $('empty').querySelector('button').onclick = () => openBand(band);
    return;
  }
  const missed = missedIds().length, all = pool().length;
  $('empty').innerHTML = `<h2>You've played all ${all} songs</h2>
    <p>You got ${all - missed} and missed ${missed}. Your stats stay whatever you pick.</p>
    <div class="row">${missed ? `<button class="solid" data-reset="missed">Replay the ${missed} I missed</button>` : ''}<button data-reset="all">Start over with every song</button></div>`;
}

const missedIds = () => pool().map(s => s.id).filter(id => state.played[id] === 0);
function reset(kind) {
  for (const id of kind === 'missed' ? missedIds() : pool().map(s => s.id)) delete state.played[id];
  deal(!open(round()));
}

/* ---------- Your songs ---------- */

function streaks(log) {
  let best = 0, now = 0;
  for (const { r } of log) { now = r ? now + 1 : 0; best = Math.max(best, now); }
  return { best, now };
}

function renderSongs() {
  const { played } = state, mixed = state.band === MIXED, mine = new Set(pool().map(s => s.id));
  const log = state.log.filter(x => byId.has(x.id) && mine.has(x.id));
  const wins = log.filter(x => x.r).length, streak = streaks(log);
  const dist = [1, 2, 3, 4, 5, 6, 0].map(n => [n, log.filter(x => x.r === n).length]);
  const max = Math.max(1, ...dist.map(d => d[1]));
  const names = [...new Set(pool().map(performer))].sort((a, b) => a.localeCompare(b));
  const groups = mixed ? ARTISTS.map(a => [a.name, pool(a.id)])
    : various() ? names.map(name => [name, pool().filter(s => performer(s) === name)])
    : [...new Set(pool().map(s => s.album))].map(album => [album, pool().filter(s => s.album === album)]);
  const missed = missedIds().length, total = pool().length - unplayed().length;
  $('songsBody').innerHTML = `
    <div class="numbers">
      <div><b>${log.length}</b><span>rounds</span></div>
      <div><b>${log.length ? Math.round(wins / log.length * 100) : 0}%</b><span>solved</span></div>
      <div><b>${streak.now}</b><span>in a row</span></div>
      <div><b>${streak.best}</b><span>best run</span></div>
    </div>
    ${log.length ? `<div class="dist">${dist.map(([n, c]) => `<div>${n ? `Try ${n}` : 'Missed'}<i${c ? ` style="width:${c / max * 100}%"` : ' class="zero"'}>${c}</i></div>`).join('')}</div>` : ''}
    <div class="albums">${groups.map(([title, all]) => {
      const done = all.filter(s => s.id in played);
      const pips = [...done.map(s => played[s.id] ? 'right' : 'wrong').sort(), ...Array(all.length - done.length).fill('')];
      const progress = mixed ? `<span class="meter"><i style="width:${done.length / all.length * 100}%"></i></span>`
        : `<span class="pips">${pips.map(p => `<i class="sq ${p}"></i>`).join('')}</span>`;
      return `<details><summary><img src="${esc((mixed ? ARTISTS.find(a => a.name === title).cover : all[0].art).replace('400x400', '200x200'))}" alt="" loading="lazy"><strong>${esc(title)}</strong><span class="n">${done.length}/${all.length}</span>${progress}</summary>
        <ul>${done.map(s => `<li>${esc(s.name)}<span>${played[s.id] ? `Try ${played[s.id]}` : 'Missed'}</span></li>`).join('') || '<li>Nothing played yet.</li>'}</ul></details>`;
    }).join('')}</div>
    ${total ? `<div class="row reset">${missed ? `<button data-reset="missed">Bring back the ${missed} I missed</button>` : ''}<button data-reset="all">Bring back every song</button></div>` : ''}`;
}

/* ---------- Guessing ---------- */

let options = [], active = -1, chosen = null;
const field = $('input'), list = $('options');

function showOptions() {
  const q = norm(field.value);
  const guessed = new Set(round().guesses);
  const mixed = various();
  options = !q ? [] : pool().filter(s => !guessed.has(s.id) && (norm(s.name).includes(q) || norm(s.album).includes(q) || (mixed && norm(performer(s)).includes(q))))
    .sort((a, b) => rank(a, q) - rank(b, q) || a.name.localeCompare(b.name)).slice(0, 80);
  active = options.length ? 0 : -1;
  list.innerHTML = options.map((s, i) => `<li role="option" id="opt${i}" data-i="${i}">${esc(s.name)}<small>${mixed ? esc(performer(s)) : s.album === NON_ALBUM ? 'Non-album' : esc(s.album)}</small></li>`).join('');
  list.hidden = !options.length;
  list.scrollTop = 0;
  field.setAttribute('aria-expanded', !list.hidden);
  markActive();
}
const rank = (s, q) => norm(s.name) === q ? 0 : norm(s.name).startsWith(q) ? 1 : norm(s.name).includes(q) ? 2 : 3;
function markActive() {
  [...list.children].forEach((li, i) => li.setAttribute('aria-selected', i === active));
  if (active >= 0) { field.setAttribute('aria-activedescendant', `opt${active}`); list.children[active].scrollIntoView({ block: 'nearest' }); }
  else field.removeAttribute('aria-activedescendant');
}
function closeOptions() {
  options = []; active = -1; list.hidden = true;
  field.setAttribute('aria-expanded', 'false');
  field.removeAttribute('aria-activedescendant');
}
function choose(i) { chosen = options[i].id; field.value = options[i].name; closeOptions(); field.focus(); }

function take(guess) {
  const r = round();
  if (!r || r.done) return;
  stop();
  latest = r.guesses.length;
  r.guesses.push(guess);
  if (guess === r.id || r.guesses.length >= TRIES) {
    r.done = true;
    r.won = guess === r.id;
    const tries = r.won ? r.guesses.length : 0;
    state.played[r.id] = tries;
    state.log.push({ id: r.id, r: tries, a: state.band });
    field.blur();
  }
  field.value = '';
  chosen = null;
  closeOptions();
  save();
  render();
}

field.addEventListener('input', () => { chosen = null; showOptions(); });
field.addEventListener('blur', closeOptions);
field.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeOptions();
  if (!options.length) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    active = (active + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length;
    markActive();
  } else if (e.key === 'Enter') { e.preventDefault(); choose(active); }
});
list.addEventListener('pointerdown', e => e.preventDefault());
list.addEventListener('mousedown', e => e.preventDefault());
list.addEventListener('click', e => { const li = e.target.closest('li'); if (li) choose(+li.dataset.i); });
$('form').addEventListener('submit', e => {
  e.preventDefault();
  if (chosen) return take(chosen);
  const matches = pool().filter(s => norm(s.name) === norm(field.value) && !round().guesses.includes(s.id));
  if (matches.length === 1) return take(matches[0].id);
  // Two artists share this title: let the player say which.
  if (matches.length) { field.focus(); return showOptions(); }
  field.classList.remove('shake'); void field.offsetWidth; field.classList.add('shake');
  field.focus();
});
$('skip').onclick = () => take(null);
$('play').onclick = play;

/* ---------- Page ---------- */

$('strip').innerHTML = BANDS.map(b => `<button data-band="${b.id}">${cover(b, '200x200')}<span>${esc(b.name)}</span></button>`).join('');
$('strip').onclick = e => {
  const band = e.target.closest('[data-band]')?.dataset.band;
  if (!band || band === state.band) return;
  if (view === 'songs') { state.band = band; save(); showSongs(); } else openBand(band);
};
$('bandList').onclick = e => { const b = e.target.closest('[data-band]'); if (b) { openBand(b.dataset.band); scrollTo(0, 0); } };
for (const [name, open] of Object.entries({ bands: showBands, game: () => deal(), songs: showSongs }))
  document.querySelector(`nav [data-view=${name}]`).onclick = () => { open(); scrollTo(0, 0); };
$('openHelp').onclick = () => $('help').showModal();
document.addEventListener('click', e => {
  if (e.target.closest('[data-close]') || e.target.matches('dialog')) e.target.closest('dialog').close();
  const kind = e.target.closest('[data-reset]')?.dataset.reset;
  if (kind && (e.target.closest('#empty') || confirm(`${kind === 'all' ? 'Every song' : 'The songs you missed'}${state.band === MIXED ? ' from every band' : ` in ${bandName(state.band)}`} can come up again. Your stats stay.`))) reset(kind);
});
document.addEventListener('keydown', e => {
  if (e.key !== ' ' || e.repeat || view !== 'game' || !round() || document.querySelector('dialog[open]') || e.target.closest('input, button, a, summary')) return;
  e.preventDefault();
  play();
});
window.addEventListener('storage', e => {
  if (e.key !== KEY) return;
  // Another tab moved on: take its history, stay on this tab's band.
  const { band } = state, mine = round();
  stop();
  state = { ...read(), band };
  if (view === 'bands' || !band) return showBands();
  if (mine) state.rounds[band] ??= mine;
  render();
  if (view === 'songs') renderSongs();
  if (round() && round().id !== clipId) loadAudio();
});
new ResizeObserver(() => { if (round() && !source) drawWave(); }).observe($('wave'));
new ResizeObserver(slide).observe(document.querySelector('nav'));

deal();
