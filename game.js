'use strict';
const CLIPS = [0.5, 1, 2, 4, 8, 15];
const TRIES = CLIPS.length;
const BARS = 14;
const KEY = 'never-twice';

const $ = id => document.getElementById(id);
const NON_ALBUM = 'Non-album songs';
const FIRST = 'twenty-one-pilots';
const MIXED = 'mixed';
const CUSTOM = 'custom';

// songs.js leaves out the part all of these addresses share.
for (const s of SONGS) {
  s.url = s.url.replace('~', 'https://audio-ssl.itunes.apple.com/itunes-assets/');
  s.art = s.art.replace('~', 'https://is1-ssl.mzstatic.com/image/thumb/');
}
const byId = new Map(SONGS.map(s => [s.id, s]));

/* ---------- What can be played ----------
   Everything the player can pick is a "band" here, playlists and decades included. */

const listed = new Set(PLAYLISTS.flatMap(p => p.ids));
// Decades, years and genres stick to songs people know.
// The Greek songs stay out of them: the store only knows when the album they are on came out, and many are collections.
const HITS = SONGS.filter(s => !s.greek && (s.by || s.popular || listed.has(s.id)));
const LATEST = Math.max(...SONGS.map(s => +s.year));
const yearName = year => year === new Date().getFullYear() ? 'This year' : year === new Date().getFullYear() - 1 ? 'Last year' : String(year);
const YEARS = [...[1970, 1980, 1990, 2000, 2010, 2020].map(y => ({ id: `era-${y}`, name: `${y}s`, kind: 'year', from: y, to: y + 9 })),
  ...[LATEST - 1, LATEST].map(y => ({ id: `year-${y}`, name: yearName(y), kind: 'year', from: y, to: y }))];
const GENRES = ['Rock', 'Alternative', 'Pop', 'Dance', 'K-Pop', 'Latin']
  .map(name => ({ id: `genre-${name.toLowerCase().replace(/[^a-z]+/g, '-')}`, name, kind: 'genre' }));
const covers = songs => [...new Set(songs.map(s => s.art))].slice(0, 4);
const LISTS = PLAYLISTS.filter(p => !p.hidden).map(p => ({ ...p, kind: 'list', covers: covers(p.ids.map(id => byId.get(id))) }));
const SOURCES = [...ARTISTS.map(a => ({ ...a, kind: 'artist' })), ...LISTS];
const BANDS = [...SOURCES, { id: MIXED, name: 'Mixed', kind: 'mix', covers: ARTISTS.slice(0, 4).map(a => a.cover) }, { id: CUSTOM, name: 'Your mix', kind: 'mix' }, ...YEARS, ...GENRES];
// Only a choice inside Your mix.
const ALL_GREEK = { id: 'all-greek', name: 'All Greek songs', kind: 'greek', greek: 1 };
const bandOf = new Map([...BANDS, ALL_GREEK].map(b => [b.id, b]));
const bandName = id => bandOf.get(id).name;
// Every artist has a choice of popular or all songs. These two start with all of them.
const WHOLE = [FIRST, 'bts'];
const hasChoice = id => bandOf.get(id)?.kind === 'artist' && SONGS.some(s => s.artist === id && !s.popular);
const playsAll = id => state.all[id] ?? WHOLE.includes(id);
let accent = LOOK[MIXED].accent;
const performer = song => song.by ?? bandName(song.artist);
const people = song => performer(song).toLowerCase().split(/\s*[,&]\s*/);
const various = () => bandOf.get(state.band).kind !== 'artist';
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const norm = s => s.toLowerCase().normalize('NFD').replace(/&/g, 'and').replace(/\$/g, 's').replace(/[^\p{L}\p{N}]/gu, '');

/* ---------- Saved history ----------
   played: songs out of the pile, id -> tries needed (0 = missed), shared by every band and Mixed
   rounds: the open round of each band
   log:    every finished round, kept when the pile is reset, used for stats
   all:    artists switched to every song (true) or the popular ones (false)
   mix:    what the player put in Your mix
   bonus:  score of Finish the lyrics
   facts:  what is shown about a song while guessing: all for the whole app, bands for the ones set differently */

const blank = () => ({ played: {}, log: [], rounds: {}, all: {}, mix: { sources: [], years: [], genres: [], out: [] }, sound: 'original', bonus: { right: 0, total: 0 }, facts: { all: {}, bands: {} }, band: null, seenHelp: false });
let canStore = true;
function read() {
  try {
    return clean(JSON.parse(localStorage.getItem(KEY)) ?? {});
  } catch { return blank(); }
}
// Brings a history from any version, or from another device, into today's shape.
function clean({ daily, endless, mode, ...saved }) {
  const s = { ...blank(), ...saved };
  // Saved before there was a choice of band, and before Daily was dropped.
  if (daily || endless) { s.rounds[FIRST] ??= endless; s.band ??= FIRST; }
  for (const [band, round] of Object.entries(s.rounds)) {
    if (round && 'endless' in round) s.rounds[band] = round.endless;
    if (!s.rounds[band]) delete s.rounds[band];
  }
  for (const group of ['sources', 'years', 'genres', 'out']) s.mix[group] = (s.mix[group] ?? []).filter(id => bandOf.has(id));
  s.facts = { all: { ...s.facts?.all }, bands: { ...s.facts?.bands } };
  if (s.sound !== 'quiet') s.sound = 'original';
  if (!bandOf.has(s.band)) s.band = null;
  return s;
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); canStore = true; }
  catch { canStore = false; }
  $('storageWarning').hidden = canStore;
  document.dispatchEvent(new Event('saved'));
}
let state = read();
// Marks that the vocals model is running. Still there on the next visit: the device ran out of memory, so that visit does without it,
// and after a second time so do all the others.
const BUSY = `${KEY}-vocals`, CRASHES = `${KEY}-vocals-crashes`;
let noModel = false;
try {
  if (localStorage.getItem(BUSY)) { localStorage.setItem(CRASHES, +localStorage.getItem(CRASHES) + 1); localStorage.removeItem(BUSY); noModel = true; }
  if (+localStorage.getItem(CRASHES) > 1) noModel = true;
} catch { /* storage is blocked */ }
const busy = on => { try { on ? localStorage.setItem(BUSY, '1') : localStorage.removeItem(BUSY); } catch { /* storage is blocked */ } };
addEventListener('pagehide', () => busy(false)); // left on purpose, not a crash

/* ---------- Choosing songs ---------- */

const pools = new Map();
function find(id) {
  const band = bandOf.get(id);
  if (band.kind === 'artist') return SONGS.filter(s => s.artist === id && (s.popular || playsAll(id)));
  if (band.kind === 'greek') return [...new Set(SOURCES.filter(b => b.greek).flatMap(b => pool(b.id)))];
  if (band.kind === 'list') return band.ids.map(song => byId.get(song));
  if (band.kind === 'year') return HITS.filter(s => +s.year >= band.from && +s.year <= band.to);
  if (band.kind === 'genre') return HITS.filter(s => s.genre === band.name);
  const everything = [...new Set([...SOURCES.flatMap(b => pool(b.id)), ...HITS])];
  if (id === MIXED) return everything;
  const { sources, years, genres, out } = state.mix, without = new Set(out.flatMap(b => [...allOf(b)]));
  // A year or genre alone means the same songs as on Browse, so no Greek ones unless they were picked.
  const from = sources.length ? [...new Set(sources.flatMap(source => pool(source)))] : years.length || genres.length ? HITS : everything;
  return from.filter(s => !without.has(s.id) && (!years.length || years.some(y => +s.year >= bandOf.get(y).from && +s.year <= bandOf.get(y).to))
    && (!genres.length || genres.some(g => bandName(g) === s.genre)));
}
function pool(band = state.band) {
  if (!pools.has(band)) { const songs = find(band); songs.ids = new Set(songs.map(s => s.id)); pools.set(band, songs); }
  return pools.get(band);
}
const unplayed = band => pool(band).map(s => s.id).filter(id => !(id in state.played));
const open = (round, band) => round && !round.done && bandOf.has(band) && pool(band).ids.has(round.id) && !(round.id in state.played) ? round.id : null;
const openRounds = () => Object.entries(state.rounds).filter(([band, round]) => open(round, band)).map(([band, round]) => ({ band, id: round.id }));
const random = list => list[Math.floor(Math.random() * list.length)];

function pick() {
  const busy = new Set(openRounds().map(r => r.id));
  let from = unplayed().filter(id => !busy.has(id));
  if (!from.length) return null;
  if (bandOf.get(state.band).kind === 'mix') {
    // Pick the artist or playlist first, so long lists don't crowd out short ones.
    const { sources } = state.mix, free = new Set(from);
    const groups = (state.band === CUSTOM && sources.length ? sources : [...ARTISTS, ...PLAYLISTS].map(b => b.id))
      .map(id => (bandOf.has(id) ? [...pool(id).ids] : PLAYLISTS.find(p => p.id === id).ids).filter(song => free.has(song))).filter(group => group.length);
    from = random(groups);
  }
  return { id: random(from), guesses: [], done: false, won: false };
}

let view = 'game';
function show(next) {
  view = next;
  for (const name of ['bands', 'game', 'songs', 'stats']) $(`${name}View`).hidden = view !== name;
  paint(view === 'bands' ? null : view === 'stats' ? bandOf.has(statsOf) ? statsOf : null : state.band);
  for (const b of document.querySelectorAll('nav button')) b.dataset.view === view ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  slide();
}

// Moves the glass highlight under the current menu item.
function slide() {
  const now = document.querySelector('nav [aria-current]'), pill = $('pill');
  if (now) { pill.style.width = `${now.offsetWidth}px`; pill.style.translate = `${now.offsetLeft}px`; }
}

const round = () => state.rounds[state.band] ?? null;
const isCurrent = r => r && byId.has(r.id) && (r.done || open(r, state.band));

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
  closeSearch();
  show('game');
  render();
  if (round()) loadAudio();
}

function openBand(band) {
  if (band === CUSTOM && !Object.values(state.mix).some(group => group.length)) return openMixer();
  stop();
  state.band = band;
  deal();
  if (!state.seenHelp) { state.seenHelp = true; save(); $('help').showModal(); }
}

const cover = (b, size) => b.cover || b.covers
  ? `<span class="cover${b.covers ? ' four' : ''}">${(b.covers ?? [b.cover]).map(art => `<img src="${esc(art.replace('400x400', b.covers ? '200x200' : size))}" alt="" loading="lazy">`).join('')}</span>`
  : `<span class="cover mark">${glyph(b.id, 5)}</span>`;

function showBands() {
  stop();
  const tile = b => {
    const all = pool(b.id).length, done = all - unplayed(b.id).length;
    const count = b.id === CUSTOM && !Object.values(state.mix).some(group => group.length) ? 'Choose what goes in' : `${done}/${all} played`;
    return `<button data-band="${b.id}" style="--accent: ${lookOf(b.id).accent}">${cover(b, '400x400')}<strong>${esc(b.name)}</strong><span class="n">${count}</span><span class="meter"><i style="width:${all ? done / all * 100 : 0}%"></i></span></button>`;
  };
  const section = (title, kind, bands) => `<h3>${title}</h3><div class="bands ${kind}">${bands.map(tile).join('')}</div>`;
  const kind = name => BANDS.filter(b => b.kind === name);
  $('bandList').innerHTML = section('Artists and mixes', 'five', [...kind('artist').filter(b => !b.greek), ...kind('mix')]) + section('Playlists', 'small', kind('list').filter(b => !b.greek))
    + section('Greek', 'small greek', SOURCES.filter(b => b.greek))
    + section('Years', 'plain', YEARS) + section('Genres', 'plain', GENRES);
  show('bands');
  scrollTo(0, 0);
}

function showSongs() {
  state.band ??= MIXED;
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
  const look = lookOf(band ?? MIXED);
  accent = look.accent;
  document.documentElement.style.setProperty('--accent', accent);
  $('logo').innerHTML = glyph(band ?? MIXED, 3);
  layer.dataset.look = key;
  layer.style.setProperty('--tint', look.accent);
  layer.style.setProperty('--glow', look.glow);
  if (band) layer.innerHTML = scene(band);
  wrap.append(layer);
  layer.offsetWidth;
  layer.classList.add('on');
}

/* ---------- Audio ----------
   Clips are cut from decoded samples, so 0.5 s really is 0.5 s. */

let ctx, source, clip = null, clipId = null, clipSound = null, startedAt = 0, frame = 0, failed = false;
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
    // A download that was cut off while the page was in the background never answers.
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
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

function toBuffer(channels, sampleRate) {
  const buffer = new AudioBuffer({ length: channels[0].length, numberOfChannels: channels.length, sampleRate });
  channels.forEach((samples, i) => buffer.copyToChannel(samples, i));
  return buffer;
}

// Taking the vocals out. The page can also be opened as a plain file, which isn't allowed to load the model
// from its own folder, so then it comes from the website.
const VOCALS = new URL('vocals/', location.protocol === 'file:' ? 'https://shieldcy.github.io/song-guesser/' : location.href).href;
const PATIENCE = 25000; // no sign of life for this long means it hangs
let worker = null, modelFails = 0;
const jobs = new Map();

function startWorker() {
  if (worker) return worker;
  const url = URL.createObjectURL(new Blob([`import '${VOCALS}worker.js';`], { type: 'text/javascript' }));
  const w = new Worker(url, { type: 'module' });
  let timer = 0;
  worker = { post: (...message) => { listen(); w.postMessage(...message); }, fail };
  function fail(error) {
    clearTimeout(timer);
    w.terminate();
    URL.revokeObjectURL(url);
    if (worker?.fail === fail) worker = null;
    busy(false);
    for (const job of jobs.values()) job.reject(error);
    jobs.clear();
  }
  function listen() { clearTimeout(timer); timer = setTimeout(() => fail(new Error('Timed out')), PATIENCE); }
  w.onmessage = ({ data }) => {
    listen();
    if (data.ready || data.progress) return;
    if (data.working) { busy(true); return; }
    busy(false);
    const job = jobs.get(data.id);
    jobs.delete(data.id);
    if (!jobs.size) clearTimeout(timer);
    if (data.error) { job?.reject(new Error(data.error)); fail(new Error(data.error)); } else job?.resolve(data.channels);
  };
  w.onerror = e => { e.preventDefault(); fail(new Error('No worker')); };
  return worker;
}

async function withModel({ buffer, offset }) {
  const rate = buffer.sampleRate, need = Math.ceil((offset + CLIPS[TRIES - 1] + 0.5) * rate), id = Math.random();
  const left = buffer.getChannelData(0).slice(0, need), right = buffer.getChannelData(buffer.numberOfChannels - 1).slice(0, need);
  const channels = await new Promise((resolve, reject) => { jobs.set(id, { resolve, reject }); startWorker().post({ id, left, right }, [left.buffer, right.buffer]); });
  return { buffer: toBuffer(channels, rate), offset };
}

// Works on any device: singing is nearly always in the middle, so what both sides share is taken away, except for the bass.
async function simply({ buffer, offset }) {
  const rate = buffer.sampleRate, length = Math.min(buffer.length, Math.ceil((offset + CLIPS[TRIES - 1] + 0.5) * rate));
  const l = buffer.getChannelData(0), r = buffer.getChannelData(buffer.numberOfChannels - 1);
  let middle = 0, sides = 0;
  for (let i = 0; i < length; i++) { middle += (l[i] + r[i]) ** 2; sides += (l[i] - r[i]) ** 2; }
  const wide = sides > middle * 0.02, sound = new OfflineAudioContext(1, length, rate), from = sound.createBufferSource();
  from.buffer = toBuffer([l.slice(0, length), r.slice(0, length)], rate);
  const split = sound.createChannelSplitter(2);
  const part = (gains, filters) => {
    const sum = sound.createGain();
    gains.forEach((value, side) => { const gain = sound.createGain(); gain.gain.value = value; split.connect(gain, side).connect(sum); });
    filters.reduce((node, options) => node.connect(new BiquadFilterNode(sound, options)), sum).connect(sound.destination);
  };
  from.connect(split);
  if (wide) { part([1, -1], []); part([0.5, 0.5], [{ type: 'lowpass', frequency: 130 }, { type: 'lowpass', frequency: 130 }]); }
  // Recorded in mono: turn down the range voices are in.
  else part([0.5, 0.5], [350, 900, 2300].map(frequency => ({ type: 'peaking', frequency, Q: 0.7, gain: -14 })));
  from.start();
  const data = (await sound.startRendering()).getChannelData(0);
  let after = 0, top = 0;
  for (const x of data) { after += x * x; top = Math.max(top, Math.abs(x)); }
  const louder = Math.min(Math.sqrt(middle / 4 / (after || 1)), 4, 0.98 / (top || 1));
  return { buffer: toBuffer([data.map(x => x * louder)], rate), offset, simple: true };
}

function quieter(loaded) {
  if (noModel) return loaded.simple ??= simply(loaded);
  return loaded.quiet ??= withModel(loaded).catch(() => { if (++modelFails > 1) noModel = true; delete loaded.quiet; return loaded.simple ??= simply(loaded); });
}

// The answer always plays as it was recorded.
const soundNow = () => round().done ? 'original' : state.sound;
async function loadAudio() {
  const { id } = round(), sound = soundNow();
  clip = null; clipId = id; clipSound = sound; failed = false;
  const mine = () => clipId === id && clipSound === sound;
  renderPlayer();
  if (!cache.has(id)) {
    const job = fetchClip(byId.get(id));
    job.catch(() => cache.delete(id));
    cache.set(id, job);
    if (cache.size > 4) cache.delete(cache.keys().next().value);
  }
  try {
    const loaded = await cache.get(id);
    if (sound === 'original') { if (mine()) clip = loaded; }
    else {
      const best = quieter(loaded);
      // The model needs a while the first time. Play the simple version until it is there.
      const first = await Promise.race([best, new Promise(done => setTimeout(done, 3000))]) ?? await (loaded.simple ??= simply(loaded));
      if (mine()) clip = first;
      if (first.simple) best.then(function swap(better) {
        if (!mine() || clip !== first) return;
        if (source) return void setTimeout(swap, 300, better);
        clip = better;
        renderPlayer();
      });
    }
  } catch { if (mine()) failed = true; }
  if (mine()) renderPlayer();
}

const level = () => Math.min(round().guesses.length, TRIES - 1);
const fullLength = () => clip.buffer.duration - clip.offset;
const limit = () => round().done ? fullLength() : CLIPS[level()];

async function play() {
  if (failed) return loadAudio();
  if (source) return stop();
  if (!clip) return;
  // Safari pauses the sound when the player switches to another app, and often can't wake it up again. A new one always works,
  // but it has to be made right here, while the press counts as permission to play.
  if (ctx && (tired || ctx.state !== 'running')) dropSound();
  if (!ctx) {
    // Keeps iPhones audible when the ringer switch is off.
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
    const made = ctx = new AudioContext();
    tired = false;
    made.onstatechange = () => { if (ctx === made && source && made.state !== 'running') { tired = true; stop(); } };
  }
  const asked = clip, mine = ctx;
  await Promise.race([mine.resume(), new Promise(done => setTimeout(done, 1500))]).catch(() => {});
  if (clip !== asked || source || ctx !== mine) return;
  if (mine.state !== 'running') { dropSound(); $('status').textContent = "The sound didn't start. Press play again."; return; }
  const length = Math.min(limit(), fullLength());
  const gain = ctx.createGain();
  source = ctx.createBufferSource();
  source.buffer = clip.buffer;
  source.connect(gain).connect(ctx.destination);
  startedAt = ctx.currentTime + 0.1;
  gain.gain.setValueAtTime(1, startedAt + length - 0.004);
  gain.gain.linearRampToValueAtTime(0, startedAt + length);
  source.start(startedAt, clip.offset, length);
  // The clip ends right on its symbol, so leave that lit for a moment.
  source.onended = () => { stop(); follow(length); fading = setTimeout(follow, 700, -1); };
  heardAt = { time: ctx.currentTime, at: performance.now() };
  renderPlayer();
  tick();
}

let tired = false, heardAt = null;
function dropSound() {
  const old = ctx;
  stop();
  ctx = null;
  old?.close().catch(() => {});
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { tired = true; hiddenAt = Date.now(); return; }
  if (source && ctx.state !== 'running') stop();
  // The clip was still loading when the player left, and nothing came of it.
  if (view === 'game' && round() && !clip && !failed && clipSound === 'original' && Date.now() - hiddenAt > 3000) { cache.delete(clipId); loadAudio(); }
});
let hiddenAt = 0;

function stop() {
  if (!source) return;
  const old = source;
  source = null;
  old.onended = null;
  try { old.stop(); } catch { /* its sound is already gone */ }
  cancelAnimationFrame(frame);
  follow(-1);
  if (round()) renderPlayer();
}

function tick() {
  // The sound says it plays, but its clock stands still: let the button work again.
  if (ctx.currentTime !== heardAt.time) heardAt = { time: ctx.currentTime, at: performance.now() };
  else if (performance.now() - heardAt.at > 1500) { tired = true; return stop(); }
  const time = ctx.currentTime - startedAt - (ctx.outputLatency || 0);
  drawWave(Math.max(0, time));
  follow(time);
  frame = requestAnimationFrame(tick);
}

// Lights up each symbol when the music gets to its time: 1s at one second, 4s at four.
let fading = 0;
function follow(time) {
  clearTimeout(fading);
  const reached = CLIPS.filter(end => time >= end - 0.02).length;
  [...$('tries').children].forEach((li, i) => {
    li.classList.toggle('lit', i < reached);
    li.classList.toggle('at', i === reached - 1);
  });
}

/* ---------- Waveform ----------
   While guessing, each try gets an equal sixth so the first short clip is visible.
   Afterwards the last part covers the rest of the preview. */

function barTimes() {
  // After the round the last part runs on to the end of the preview.
  const ends = round().done && clip ? [...CLIPS.slice(0, -1), fullLength()] : CLIPS;
  return ends.flatMap((end, i) => {
    const start = ends[i - 1] ?? 0, step = (end - start) / BARS;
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

  const key = `${clip ? clipId + clipSound + !!clip.simple : ''}|${round().done}|${level()}`;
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

const verdictOf = (guess, answer) => {
  if (guess === null) return 'skip';
  if (guess === answer.id) return 'right';
  const song = byId.get(guess);
  if (!song || !people(song).some(p => people(answer).includes(p))) return 'wrong';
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
  $('current').textContent = bandName(state.band);
  $('songSet').parentElement.hidden = !hasChoice(state.band);
  $('songSet').textContent = playsAll(state.band) ? 'All songs' : 'Popular songs';
  $('editMix').hidden = state.band !== CUSTOM;
  $('sound').setAttribute('aria-pressed', state.sound === 'quiet');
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
  $('facts').hidden = r.done;
  renderFacts(answer);
  renderHint(r, answer);
  const n = r.guesses.length;
  $('skip').textContent = n >= TRIES - 1 ? 'Give up' : `Skip, +${+(CLIPS[n + 1] - CLIPS[n]).toFixed(1)}s`;
  $('result').hidden = !r.done;
  $('game').classList.toggle('done', r.done);
  if (r.done) renderResult(r, answer);
  latest = -1;
  renderPlayer();
}

/* ---------- Help while guessing ----------
   extras.js has a hint for the songs people know, and their YouTube video with its views on the day of the lookup. */

const viewsOf = song => YOUTUBE[song.id]?.[1];
const short = n => new Intl.NumberFormat('en', { notation: 'compact', maximumSignificantDigits: n < 1e3 ? 3 : 2 }).format(n);
const styleOf = song => song.genre ?? (!song.greek ? '' : bandOf.get('greek-rock').ids.includes(song.id) ? 'Greek rock' : bandOf.get('greek-entechna').ids.includes(song.id) ? 'Έντεχνα' : 'Greek');
function renderFacts(song) {
  const views = viewsOf(song);
  // For Greek songs the store only knows the year of the album, which can be a later collection.
  const facts = { year: song.greek ? `${song.year} album` : song.year, genre: styleOf(song), views: views && `${short(views)} YouTube views` };
  const shown = Object.keys(FACTS).filter(key => showsFact(key) && facts[key]);
  $('facts').innerHTML = `${shown.map(key => `<li>${esc(facts[key]).replace('YouTube ', '<span>YouTube </span>')}</li>`).join('')}<li class="edit"><button type="button" id="editFacts" aria-label="Choose the song info to show" title="Song info"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h8M18 8h2M4 16h2M12 16h8"/><circle cx="15" cy="8" r="2.600"/><circle cx="9" cy="16" r="2.600"/></svg></button></li>`;
  $('editFacts').onclick = openFacts;
}

const FACTS = { year: 'Year', genre: 'Genre', views: 'YouTube views' };
const showsFact = (key, band = state.band) => state.facts.bands[band]?.[key] ?? state.facts.all[key] ?? true;
function openFacts() {
  let everywhere = false;
  openWindow('Song info');
  const draw = () => {
    const on = key => everywhere ? state.facts.all[key] ?? true : showsFact(key);
    $('windowBody').innerHTML = `
      <div class="switch"><button type="button" data-where="here" aria-pressed="${!everywhere}">Only here</button><button type="button" data-where="all" aria-pressed="${everywhere}">Everywhere</button></div>
      <p>${everywhere ? 'For every artist, playlist and mix, including the ones you set separately.' : `Only when you play ${esc(bandName(state.band))}.`}</p>
      ${Object.entries(FACTS).map(([key, name]) => `<button type="button" class="toggle" role="switch" data-fact="${key}" aria-checked="${on(key)}">${name}<i></i></button>`).join('')}`;
  };
  draw();
  $('windowBody').onclick = e => {
    const { where, fact } = e.target.closest('button')?.dataset ?? {};
    if (!where && !fact) return;
    if (where) everywhere = where === 'all';
    else {
      const { all, bands } = state.facts, value = e.target.closest('button').getAttribute('aria-checked') !== 'true';
      if (everywhere) { all[fact] = value; for (const own of Object.values(bands)) delete own[fact]; }
      else (bands[state.band] ??= {})[fact] = value;
      save();
      renderFacts(byId.get(round().id));
    }
    draw();
    $('windowBody').querySelector(where ? `[data-where=${where}]` : `[data-fact=${fact}]`).focus();
  };
}

// Songs without a written hint get a line of the lyrics that doesn't contain the title.
async function hintFor(song) {
  if (HINTS[song.id]) return `The title in other words: <b>${esc(HINTS[song.id])}</b>`;
  const sound = s => song.greek ? greekSound(s) : s.toLowerCase(), title = sound(song.name).split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 3);
  const lines = (await lyricsOf(song).catch(() => '')).split('\n').map(l => l.trim()).filter(l => l.length >= 15 && l.length <= 64 && !/^[[(♪*]|:$/.test(l) && !norm(l).includes(norm(song.name)) && !title.some(w => sound(l).includes(w)));
  return lines.length ? `From the lyrics: <b>${esc(lines[Math.floor(dice(song.id)() * lines.length)])}</b>` : '';
}
async function renderHint(r, song) {
  const area = $('hint');
  area.hidden = r.done || r.guesses.length < TRIES - 1;
  if (area.hidden) { area.innerHTML = ''; return; }
  if (!r.hint) {
    area.innerHTML = '<button type="button">Show a hint</button>';
    area.firstElementChild.onclick = () => { r.hint = true; save(); renderHint(r, song); };
    return;
  }
  if (area.dataset.song === song.id && area.querySelector('p')) return;
  area.dataset.song = song.id;
  area.innerHTML = '<p>Looking for a hint…</p>';
  const hint = await hintFor(song);
  if (round() === r && !r.done) area.innerHTML = `<p>${hint || 'No hint for this one, sorry.'}</p>`;
}

function renderStatus() {
  const r = round();
  $('status').textContent = failed ? "The clip didn't load. Check your connection and press play to try again."
    : !clip ? 'Loading the clip…'
    : r.done ? 'Play the whole preview'
    : `Try ${r.guesses.length + 1} of ${TRIES}. You can hear ${seconds(CLIPS[level()])}.`;
}

function renderPlayer() {
  const r = round();
  if (!r) return;
  $('play').disabled = !clip && !failed;
  $('play').classList.toggle('on', !!source);
  $('play').setAttribute('aria-label', failed ? 'Try loading again' : source ? 'Stop' : 'Play clip');
  $('playIcon').setAttribute('d', source ? 'M6 5h4v14H6zM14 5h4v14h-4z' : 'M7 4l13 8-13 8z');
  renderStatus();
  if (!source) drawWave();
}

function renderResult(r, song) {
  const n = r.guesses.length, video = YOUTUBE[song.id]?.[0];
  const verdict = !r.won ? 'Missed it.' : n === 1 ? `Got it from ${seconds(CLIPS[0])}.` : `Got it in ${n} tries.`;
  const search = `https://www.youtube.com/results?search_query=${encodeURIComponent(`${performer(song)} ${song.name}`)}`;
  $('result').innerHTML = `
    <img src="${esc(song.art)}" alt="Cover of ${esc(song.album)}">
    <div><p class="verdict">${verdict}</p><h2>${esc(song.name)}</h2><p>${various() ? `${esc(performer(song))}<br>` : ''}${song.album === NON_ALBUM ? 'Non-album song' : esc(song.album)}, ${song.year}</p></div>
    <div class="extra">
      <button class="solid" id="next">Next song</button>
      <div class="row">
        <button id="lyrics" disabled>Finish the lyrics</button>
        ${video ? '<button id="watch">YouTube</button>' : `<a class="button" href="${search}" target="_blank" rel="noopener">YouTube</a>`}
        <a class="button" href="https://music.apple.com/${song.country ?? 'us'}/song/${song.track}" target="_blank" rel="noopener">Apple Music</a>
      </div>
    </div>`;
  $('next').onclick = () => deal(true);
  const lyrics = $('lyrics');
  lyrics.onclick = () => { openWindow('Finish the lyrics'); renderBonus(r, song); };
  // Only offered when the lyrics are there.
  if (!r.bonus) questionFor(song).then(q => { lyrics.disabled = false; lyrics.hidden = !q; });
  if (video) $('watch').onclick = () => openVideo(video, song);
}

// The lyrics and the video open in a window of their own.
function openWindow(title, wide = false) {
  stop();
  $('windowTitle').textContent = title;
  $('windowBody').innerHTML = '';
  $('window').classList.toggle('wide', wide);
  $('window').showModal();
}
function openVideo(id, song) {
  openWindow(song.name, true);
  $('windowBody').innerHTML = `<div class="video"><iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0" title="YouTube video" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>`;
}
// Emptied on closing, so a video doesn't play on.
$('window').addEventListener('close', () => { $('windowBody').innerHTML = ''; $('windowBody').onclick = null; });

/* ---------- Finish the lyrics ----------
   One line of the song, and four to choose the next one from. Lyrics are fetched when needed and never saved. */

const questions = new Map();

// The same song always gives the same question, so reloading doesn't offer a new one.
function dice(seed) {
  let n = [...seed].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261);
  return () => { n = Math.imul(n ^ (n >>> 15), 2246822507) + 1831565813 | 0; return ((n ^ (n >>> 13)) >>> 0) / 4294967296; };
}
const shuffle = (list, roll) => list.map(item => [roll(), item]).sort((a, b) => a[0] - b[0]).map(([, item]) => item);

async function lyricsOf(song) {
  const name = norm(song.name), singer = (song.by ?? bandOf.get(song.artist).written ?? performer(song)).split(/\s*[,&]\s/)[0];
  const ask = async query => {
    const res = await fetch(`https://lrclib.net/api/search?${new URLSearchParams(query)}`, { headers: { 'Lrclib-Client': 'Song Guesser (https://github.com/shieldcy/song-guesser)' }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(res.status);
    const usable = (await res.json()).filter(f => f.plainLyrics);
    if (song.greek) return usable.find(f => greekSound(f.trackName).startsWith(greekSound(song.name)))?.plainLyrics;
    return (usable.find(f => norm(f.trackName) === name) ?? usable.find(f => norm(f.trackName).startsWith(name)))?.plainLyrics;
  };
  return await ask({ track_name: song.name, artist_name: singer }) ?? (song.greek ? await ask({ q: `${song.name} ${singer}` }) : '') ?? '';
}

function lyricQuestion(song, lyrics) {
  const roll = dice(song.id), lines = lyrics.split('\n').map(l => l.trim());
  const fits = l => l && l.length >= 12 && l.length <= 64 && !/^[[(♪*]|:$/.test(l);
  const after = new Map();
  lines.forEach((l, i) => { if (fits(l) && lines[i + 1]) after.set(norm(l), (after.get(norm(l)) ?? new Set()).add(norm(lines[i + 1]))); });
  // Only lines that are always followed by the same one, so there is one right answer.
  const starts = lines.map((l, i) => i).filter(i => fits(lines[i]) && fits(lines[i + 1] ?? '') && norm(lines[i]) !== norm(lines[i + 1]) && after.get(norm(lines[i])).size === 1);
  if (!starts.length) return null;
  const start = starts[Math.floor(roll() * starts.length)], ask = lines[start], right = lines[start + 1];
  // Wrong answers in another alphabet would give it away.
  const plain = l => !/[^\p{Script=Latin}\p{N}\p{P}\p{Zs}\p{S}\p{M}]/u.test(l);
  const others = [...new Map(lines.filter(l => fits(l) && plain(l) === plain(right)).map(l => [norm(l), l]))].filter(([k]) => k && k !== norm(ask) && k !== norm(right)).map(([, l]) => l);
  if (others.length < 3) return null;
  return { title: 'Which line comes next?', ask, right, choices: shuffle([right, ...shuffle(others, roll).slice(0, 3)], roll) };
}
function questionFor(song) {
  if (!questions.has(song.id)) questions.set(song.id, lyricsOf(song).then(lyrics => lyricQuestion(song, lyrics)).catch(() => { questions.delete(song.id); return null; }));
  return questions.get(song.id);
}

const bonusScore = () => `${state.bonus.right} right out of ${state.bonus.total} so far.`;
async function renderBonus(r, song) {
  const area = document.createElement('div');
  $('windowBody').replaceChildren(area);
  const q = await questionFor(song);
  if (!q || !area.isConnected || r.bonus) return;
  area.innerHTML = `<blockquote>${esc(q.ask)}</blockquote><p>${q.title}</p>
    <div class="answers">${q.choices.map((c, i) => `<button data-i="${i}">${esc(c)}</button>`).join('')}</div>`;
  area.querySelector('.answers').onclick = e => {
    const button = e.target.closest('button');
    if (!button || r.bonus) return;
    const won = q.choices[button.dataset.i] === q.right;
    r.bonus = won ? 'right' : 'wrong';
    state.bonus.total++;
    if (won) state.bonus.right++;
    save();
    if (round() === r) renderResult(r, song);
    for (const b of area.querySelectorAll('.answers button')) {
      b.disabled = true;
      if (q.choices[b.dataset.i] === q.right) b.className = 'right'; else if (b === button) b.className = 'wrong';
    }
    area.insertAdjacentHTML('beforeend', `<p class="score" role="status">${won ? 'You got it.' : 'Not this time.'} ${bonusScore()}</p><button class="solid">Next song</button>`);
    area.lastElementChild.onclick = () => { $('window').close(); deal(true); scrollTo({ top: 0, behavior: 'smooth' }); };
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
  if (!all) {
    $('empty').innerHTML = '<h2>Nothing fits this mix</h2><p>Take out a year or a genre, or add another artist.</p><button class="solid">Edit your mix</button>';
    $('empty').querySelector('button').onclick = openMixer;
    return;
  }
  const more = hasChoice(state.band) && !playsAll(state.band) && SONGS.some(s => s.artist === state.band && !(s.id in state.played));
  $('empty').innerHTML = `<h2>You've played all ${all} ${more ? 'popular ' : ''}songs</h2>
    <p>You got ${all - missed} and missed ${missed}. Your stats stay whatever you pick.</p>
    <div class="row">${more ? '<button class="solid" data-all>Play the rest of the songs</button>' : ''}${missed ? `<button${more ? '' : ' class="solid"'} data-reset="missed">Replay the ${missed} I missed</button>` : ''}<button data-reset="all">Start over with every song</button></div>`;
}

function setAll(all) {
  state.all[state.band] = all;
  pools.clear();
  deal();
}

const missedIds = () => pool().map(s => s.id).filter(id => state.played[id] === 0);
function reset(kind) {
  for (const id of kind === 'missed' ? missedIds() : pool().map(s => s.id)) delete state.played[id];
  deal(!open(round(), state.band));
}

// Every song of a band, including the ones that "Popular songs" leaves out.
const allOf = band => new Set([...pool(band).ids, ...SONGS.filter(s => s.artist === band || (band === ALL_GREEK.id && s.greek)).map(s => s.id)]);

// Clears played songs, rounds and stats for one band, or for everything.
async function wipe(band) {
  const everything = band === 'everything', name = everything ? '' : bandName(band);
  const text = everything ? 'Every song you played, your stats and your lyrics score are deleted.'
    : `The songs you played from ${name} and their stats are deleted, also where they count in other playlists and mixes.`;
  if (!await ask(everything ? 'Reset all progress?' : `Reset ${name}?`, `${text}${typeof account !== 'undefined' && account.user ? ' This also applies to your other devices.' : ''} This can't be undone.`, 'Reset')) return;
  stop();
  if (everything) Object.assign(state, { played: {}, log: [], rounds: {}, bonus: blank().bonus });
  else {
    const ids = allOf(band);
    for (const id of ids) delete state.played[id];
    state.log = state.log.filter(x => !ids.has(x.id));
    for (const [place, r] of Object.entries(state.rounds)) if (place === band || (r.done && ids.has(r.id))) delete state.rounds[place];
  }
  save();
  if (view === 'stats') renderStats(); else renderSongs();
}

/* ---------- Your songs ---------- */

function renderSongs() {
  const { played } = state, mixed = state.band === MIXED;
  const names = [...new Set(pool().map(performer))].sort((a, b) => a.localeCompare(b));
  const groups = mixed ? SOURCES.map(b => [b.name, pool(b.id), b.cover ?? b.covers[0]])
    : various() ? names.map(name => [name, pool().filter(s => performer(s) === name)])
    : [...new Set(pool().map(s => s.album))].map(album => [album, pool().filter(s => s.album === album)]);
  $('songsBand').textContent = bandName(state.band);
  const missed = missedIds().length, total = pool().length - unplayed().length;
  $('songsBody').innerHTML = `
    <div class="albums">${groups.map(([title, all, art = all[0].art]) => {
      const done = all.filter(s => s.id in played);
      const pips = [...done.map(s => played[s.id] ? 'right' : 'wrong').sort(), ...Array(all.length - done.length).fill('')];
      const progress = mixed ? `<span class="meter"><i style="width:${done.length / all.length * 100}%"></i></span>`
        : `<span class="pips">${pips.map(p => `<i class="sq ${p}"></i>`).join('')}</span>`;
      return `<details><summary><img src="${esc(art.replace('400x400', '200x200'))}" alt="" loading="lazy"><strong>${esc(title)}</strong><span class="n">${done.length}/${all.length}</span>${progress}</summary>
        <ul>${done.map(s => `<li>${esc(s.name)}<span>${played[s.id] ? `Try ${played[s.id]}` : 'Missed'}</span></li>`).join('') || '<li>Nothing played yet.</li>'}</ul></details>`;
    }).join('')}</div>
    ${total ? `<div class="row reset">${missed ? `<button data-reset="missed">Bring back the ${missed} I missed</button>` : ''}<button data-reset="all">Bring back every song</button><button data-wipe="${state.band}">Reset progress</button></div>` : ''}`;
}

/* ---------- Stats ---------- */

function streaks(log) {
  let best = 0, now = 0;
  for (const { r } of log) { now = r ? now + 1 : 0; best = Math.max(best, now); }
  return { best, now };
}

const DAY = 864e5;
let statsOf = 'everything';
const share = (part, all) => all ? Math.round(part / all * 100) : 0;
const midnight = time => new Date(time).setHours(0, 0, 0, 0);

function showStats() {
  stop();
  renderStats();
  show('stats');
}

function renderStats() {
  const everything = statsOf === 'everything', { played } = state;
  $('statsBand').textContent = everything ? 'Everything' : bandName(statsOf);
  const within = everything ? null : allOf(statsOf);
  const log = state.log.filter(x => byId.has(x.id) && (everything || within.has(x.id)));
  const resetRow = `<div class="row reset"><button data-wipe="${statsOf}">${everything ? 'Reset all progress' : `Reset ${esc(bandName(statsOf))}`}</button></div>`;
  if (!log.length) {
    $('statsBody').innerHTML = `<p class="nothing">${everything ? 'Finish a song and your stats show up here.' : `You haven't finished a song from ${esc(bandName(statsOf))} yet.`}</p>${Object.keys(played).some(id => everything || within.has(id)) ? resetRow : ''}`;
    return;
  }
  const wins = log.filter(x => x.r), run = streaks(log);
  const songs = everything ? SONGS : pool(statsOf), done = songs.filter(s => s.id in played).length;
  const dist = [1, 2, 3, 4, 5, 6, 0].map(n => [n, log.filter(x => x.r === n).length]), most = Math.max(...dist.map(d => d[1]));
  const number = (value, name) => `<div><b>${value}</b><span>${name}</span></div>`;

  // Rounds from before dates were saved are left out of the chart.
  const today = midnight(Date.now()), days = Array.from({ length: 14 }, (_, i) => {
    const start = midnight(today - (13 - i) * DAY + DAY / 2), of = log.filter(x => x.t && midnight(x.t) === start);
    return { start, all: of.length, won: of.filter(x => x.r).length };
  });
  const busiest = Math.max(1, ...days.map(d => d.all)), date = (time, options) => new Date(time).toLocaleDateString(undefined, options);
  const chart = days.some(d => d.all) ? `<section><h3>Last 14 days</h3><div class="days">${days.map((d, i) =>
    `<div title="${date(d.start, { day: 'numeric', month: 'short' })}: ${d.won} right out of ${d.all}"><span>${d.all || ''}</span><i style="height:${d.all / busiest * 100}%"><i style="height:${share(d.won, d.all)}%"></i></i><small>${i % 2 ? '' : date(d.start, { day: 'numeric' })}</small></div>`).join('')}</div>
    <p class="note">Bright: guessed right. Dark: missed.</p></section>` : '';

  const table = (title, key, name, least) => {
    const rows = new Map();
    for (const x of log) { const k = key(x); if (k) { const row = rows.get(k) ?? { all: 0, won: 0, tries: 0 }; row.all++; if (x.r) { row.won++; row.tries += x.r; } rows.set(k, row); } }
    const list = [...rows].filter(([, r]) => r.all >= least).sort(([, a], [, b]) => b.won / b.all - a.won / a.all || b.all - a.all);
    if (list.length < 2) return '';
    const line = ([k, r]) => `<li><strong>${esc(name(k))}</strong><span>${r.won}/${r.all}</span><b>${share(r.won, r.all)}%</b><span class="meter"><i style="width:${share(r.won, r.all)}%"></i></span></li>`;
    if (list.length < 10) return `<section><h3>${title}</h3><ul class="table">${list.map(line).join('')}</ul></section>`;
    return `<section><h3>${title}: best</h3><ul class="table">${list.slice(0, 5).map(line).join('')}</ul></section><section><h3>${title}: hardest</h3><ul class="table">${list.slice(-5).reverse().map(line).join('')}</ul></section>`;
  };
  const last = log.slice(-12).reverse().map(x => {
    const s = byId.get(x.id);
    return `<li><img src="${esc(s.art.replace('400x400', '100x100'))}" alt="" loading="lazy"><span><strong>${esc(s.name)}</strong><small>${esc(performer(s))}</small></span><span class="when">${x.r ? `Try ${x.r}` : 'Missed'}${x.t ? `<small>${date(x.t, { day: 'numeric', month: 'short' })}</small>` : ''}</span></li>`;
  }).join('');

  $('statsBody').innerHTML = `
    <div class="numbers">
      ${number(log.length, log.length === 1 ? 'round' : 'rounds')}
      ${number(`${share(wins.length, log.length)}%`, 'guessed right')}
      ${number(wins.length ? (wins.reduce((sum, x) => sum + x.r, 0) / wins.length).toFixed(1) : '-', 'tries on average')}
      ${number(dist[0][1], 'on the first try')}
      ${number(run.now, 'right in a row')}
      ${number(run.best, 'longest run')}
      ${number(`${done}/${songs.length}`, 'songs played')}
      ${everything ? number(state.bonus.total ? `${share(state.bonus.right, state.bonus.total)}%` : '-', 'lyrics finished right') : ''}
    </div>
    <div class="panels">
      <section><h3>How many tries</h3><div class="dist">${dist.map(([n, c]) => `<div>${n ? `Try ${n}` : 'Missed'}<i${c ? ` style="width:${c / most * 100}%"` : ' class="zero"'}>${c}</i></div>`).join('')}</div></section>
      ${chart}
      ${table('Artists', x => people(byId.get(x.id))[0], k => log.map(x => performer(byId.get(x.id)).split(/\s*[,&]\s*/)[0]).find(n => n.toLowerCase() === k), 3)}
      ${everything ? table('What you played', x => bandOf.has(x.a) && x.a, bandName, 1) : ''}
      <section><h3>Last songs</h3><ul class="recent">${last}</ul></section>
    </div>
    ${resetRow}`;
}

/* ---------- Guessing ---------- */

let options = [], active = -1, chosen = null;
const field = $('input'), list = $('options'), form = $('form');

// What the search looks at, worked out once per song.
const words = s => s.toLowerCase().normalize('NFD').replace(/\p{M}|['’]/gu, '').replace(/&/g, ' and ').replace(/\$/g, 's').split(/[^\p{L}\p{N}]+/u).filter(Boolean);
const index = new Map();
function entry(s) {
  if (!index.has(s.id)) index.set(s.id, { flat: norm(s.name), name: words(s.name), rest: [...words(performer(s)), ...words(s.album)], other: [norm(performer(s)), norm(s.album)],
    ...(s.greek && { sound: greekSound(s.name).split(' '), soundRest: greekSound(`${performer(s)} ${s.album}`).split(' ') }) });
  return index.get(s.id);
}
// Fewest typing mistakes between what was typed and the start of a word.
function mistakes(typed, word) {
  let before = [], row = Array.from({ length: word.length + 1 }, (_, i) => i);
  for (let i = 1; i <= typed.length; i++) {
    const next = [i];
    for (let j = 1; j <= word.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (typed[i - 1] === word[j - 1] ? 0 : 1),
      i > 1 && j > 1 && typed[i - 1] === word[j - 2] && typed[i - 2] === word[j - 1] ? before[j - 2] + 1 : Infinity); // two letters swapped
    before = row;
    row = next;
  }
  return Math.min(...row);
}
const allowed = typed => typed.length >= 8 ? 2 : typed.length >= 4 ? 1 : 0;
// Lower is better, null is no match.
function rank(s, q, typed) {
  const e = entry(s), starts = (list, t) => list.some(w => w.startsWith(t));
  if (e.flat === q) return 0;
  if (e.flat.startsWith(q)) return 1;
  if (typed.every(t => starts(e.name, t))) return 2;
  if (q.length > 1 && e.flat.includes(q)) return 3;
  if (typed.every(t => starts(e.name, t) || starts(e.rest, t))) return 4;
  if (q.length > 2 && e.other.some(o => o.includes(q))) return 5;
  // Greek songs also match by sound, so Greek letters and greeklish find each other.
  if (e.sound) {
    const flat = heard.join('');
    if (e.sound.join('').startsWith(flat)) return 1.5;
    if (heard.every(t => starts(e.sound, t))) return 2.5;
    if (heard.every(t => starts(e.sound, t) || starts(e.soundRest, t))) return 4.5;
  }
  return null;
}
function nearly(s, q, typed) {
  const e = entry(s);
  if (q.length >= 5 && mistakes(q, e.flat) <= allowed(q)) return 6;
  if (typed.every(t => [...e.name, ...e.rest].some(w => mistakes(t, w) <= allowed(t)))) return 7;
  return e.sound && heard.every(t => [...e.sound, ...e.soundRest].some(w => mistakes(t, w) <= allowed(t))) ? 7.5 : null;
}
let heard = [];
function search(text) {
  const q = norm(text), typed = words(text);
  heard = greekSound(text).split(' ');
  if (!q) return [];
  const guessed = new Set(round().guesses), from = pool().filter(s => !guessed.has(s.id));
  const run = score => from.map(s => [score(s, q, typed), s]).filter(([r]) => r !== null)
    .sort((a, b) => a[0] - b[0] || a[1].name.localeCompare(b[1].name)).map(([, s]) => s);
  const sure = run(rank);
  return (sure.length >= 4 ? sure : [...new Set([...sure, ...run(nearly)])]).slice(0, 50);
}
// Marks the letters that were typed.
function marked(name, typed) {
  const chars = [...name], flat = [], from = [], on = new Set();
  chars.forEach((c, i) => { for (const x of norm(c)) { flat.push(x); from.push(i); } });
  const text = flat.join('');
  for (const t of typed) { const i = text.indexOf(t); if (i >= 0) for (let k = i; k < i + t.length; k++) on.add(from[k]); }
  return chars.map((c, i) => on.has(i) ? `<mark>${esc(c)}</mark>` : esc(c)).join('').replaceAll('</mark><mark>', '');
}

function showOptions() {
  const mixed = various(), typed = words(field.value);
  options = search(field.value);
  active = options.length ? 0 : -1;
  const hint = !typed.length ? (sheet() ? 'Type part of the title, the artist or the album.' : '') : options.length ? '' : 'No song here matches that.';
  list.innerHTML = hint ? `<li class="hint" role="presentation">${hint}</li>`
    : options.map((s, i) => `<li role="option" id="opt${i}" data-i="${i}" aria-selected="${i === 0}"><span>${marked(s.name, typed)}</span><small>${mixed ? esc(performer(s)) : s.album === NON_ALBUM ? 'Non-album' : esc(s.album)}</small></li>`).join('');
  list.hidden = !list.children.length;
  list.scrollTop = 0;
  field.setAttribute('aria-expanded', !!options.length);
  options.length ? field.setAttribute('aria-activedescendant', 'opt0') : field.removeAttribute('aria-activedescendant');
  fit();
}
function move(to) {
  list.children[active]?.setAttribute('aria-selected', 'false');
  active = to;
  list.children[active].setAttribute('aria-selected', 'true');
  list.children[active].scrollIntoView({ block: 'nearest' });
  field.setAttribute('aria-activedescendant', `opt${active}`);
}
function closeOptions() {
  options = []; active = -1; list.hidden = true;
  field.setAttribute('aria-expanded', 'false');
  field.removeAttribute('aria-activedescendant');
}

// On phones and tablets the search takes over the space above the keyboard. With a mouse it is a
// dropdown that opens up or down, wherever there is more room.
const touch = matchMedia('(pointer: coarse), (max-width: 720px)'), seen = window.visualViewport;
const sheet = () => form.classList.contains('sheet');
let scrolled = 0;
function openSearch() {
  if (!touch.matches || sheet()) return;
  scrolled = scrollY;
  form.classList.add('sheet');
  document.body.classList.add('searching');
  if (field.value) field.select();
  showOptions();
}
function closeSearch() {
  closeOptions();
  if (!sheet()) return;
  form.classList.remove('sheet');
  document.body.classList.remove('searching');
  field.blur();
  scrollTo(0, scrolled);
}
function fit() {
  if (sheet()) {
    form.style.setProperty('--top', `${seen?.offsetTop ?? 0}px`);
    form.style.setProperty('--tall', `${seen?.height ?? innerHeight}px`);
    list.style.maxHeight = '';
    return;
  }
  const { top, bottom } = field.getBoundingClientRect(), below = innerHeight - bottom - 20, above = top - 84;
  const up = below < 190 && above > below;
  list.classList.toggle('up', up);
  list.style.maxHeight = `${Math.max(150, Math.min(400, up ? above : below))}px`;
}
seen?.addEventListener('resize', fit);
seen?.addEventListener('scroll', fit);

function choose(i) {
  chosen = options[i].id;
  field.value = options[i].name;
  if (sheet()) return closeSearch();
  closeOptions();
  field.focus();
}

function take(guess) {
  const r = round();
  if (!r || r.done) return;
  stop();
  latest = r.guesses.length;
  r.guesses.push(guess);
  if (guess === r.id || r.guesses.length >= TRIES) {
    r.done = true;
    r.won = guess === r.id;
    r.sound = state.sound;
    const tries = r.won ? r.guesses.length : 0;
    state.played[r.id] = tries;
    state.log.push({ id: r.id, r: tries, a: state.band, t: Date.now() });
    field.blur();
  }
  field.value = '';
  chosen = null;
  closeSearch();
  save();
  render();
  if (r.done) scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' }); // the answer is at the top
  if (r.done && clipSound !== soundNow()) loadAudio();
}

field.addEventListener('input', () => { chosen = null; showOptions(); });
field.addEventListener('focus', openSearch);
field.addEventListener('blur', () => { if (!sheet()) closeOptions(); });
field.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeSearch();
  if (!options.length) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    move((active + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length);
  } else if (e.key === 'Enter') { e.preventDefault(); choose(active); }
});
$('closeSearch').onclick = () => { if (!chosen) field.value = ''; closeSearch(); };
list.addEventListener('mousedown', e => e.preventDefault());
list.addEventListener('click', e => { const li = e.target.closest('[data-i]'); if (li) choose(+li.dataset.i); });
form.addEventListener('submit', e => {
  e.preventDefault();
  if (chosen) return take(chosen);
  const matches = pool().filter(s => norm(s.name) === norm(field.value) && !round().guesses.includes(s.id));
  if (matches.length === 1) return take(matches[0].id);
  // Two artists share this title: let the player say which.
  if (matches.length) { field.focus(); return showOptions(); }
  field.classList.remove('shake'); void field.offsetWidth; field.classList.add('shake');
  field.focus();
});
$('skip').onclick = async () => {
  const r = round();
  if (r.guesses.length >= TRIES - 1 && !await ask('Give up on this one?', "You'll see the answer, and it counts as missed.", 'Give up', 'Keep guessing')) return;
  if (round() === r) take(null);
};
$('play').onclick = play;

/* ---------- Page ---------- */

// Asks before anything that can't be undone.
function ask(title, text, yes, no = 'Cancel') {
  const box = $('confirm');
  $('confirmTitle').textContent = title;
  $('confirmText').textContent = text;
  $('confirmYes').textContent = yes;
  $('confirmNo').textContent = no;
  box.returnValue = '';
  box.showModal();
  return new Promise(resolve => box.addEventListener('close', () => resolve(box.returnValue === 'yes'), { once: true }));
}

const MIX = [['sources', 'Artists and playlists', SOURCES.filter(b => !b.greek)], ['sources', 'Greek', [ALL_GREEK, ...SOURCES.filter(b => b.greek)]], ['years', 'Years', YEARS], ['genres', 'Genres', GENRES]];
let leaving = false; // whether a tap adds something to the mix or leaves it out
const chipState = (chip, group, id) => { chip.setAttribute('aria-pressed', state.mix[group].includes(id)); chip.classList.toggle('out', state.mix.out.includes(id)); chip.setAttribute('aria-label', `${bandName(id)}${state.mix.out.includes(id) ? ', left out' : ''}`); };
function setLeaving(on) {
  leaving = on;
  $('mixIn').setAttribute('aria-pressed', !on);
  $('mixOut').setAttribute('aria-pressed', on);
  $('mixHint').textContent = on ? 'Tap anything you don\'t want to hear.' : 'Tap what you want to hear. Leave a group empty to include all of it.';
}
function openMixer() {
  setLeaving(false);
  $('mixerBody').innerHTML = MIX.map(([group, title, bands]) => `<h3>${title}</h3><div class="chips" data-group="${group}">${bands.map(b => `<button data-id="${b.id}">${esc(b.name)}</button>`).join('')}</div>`).join('');
  for (const chip of $('mixerBody').querySelectorAll('[data-id]')) chipState(chip, chip.parentElement.dataset.group, chip.dataset.id);
  countMix();
  $('mixer').showModal();
}
function countMix() {
  const all = pool(CUSTOM).length, left = unplayed(CUSTOM).length;
  $('mixCount').textContent = !all ? 'No songs fit this' : `${all} ${all === 1 ? 'song' : 'songs'}${left < all ? `, ${left} not played yet` : ''}`;
  $('playMix').disabled = !all || !Object.values(state.mix).some(group => group.length);
}
$('mixerBody').onclick = e => {
  const chip = e.target.closest('[data-id]');
  if (!chip) return;
  const { group } = chip.parentElement.dataset, { id } = chip.dataset, to = leaving ? 'out' : group, had = state.mix[to].includes(id);
  // Something is either in or left out, never both.
  for (const list of [group, 'out']) state.mix[list] = state.mix[list].filter(x => x !== id);
  if (!had) state.mix[to].push(id);
  chipState(chip, group, id);
  pools.delete(CUSTOM);
  save();
  countMix();
};
$('mixIn').onclick = () => setLeaving(false);
$('mixOut').onclick = () => setLeaving(true);
$('playMix').onclick = () => { $('mixer').close(); openBand(CUSTOM); scrollTo(0, 0); };
// Closed without pressing Play: an open round may no longer fit the mix.
$('mixer').addEventListener('close', () => { if (view === 'bands') showBands(); else if (state.band === CUSTOM && !isCurrent(round())) deal(); });
$('editMix').onclick = openMixer;
$('sound').onclick = () => {
  state.sound = state.sound === 'quiet' ? 'original' : 'quiet';
  $('sound').setAttribute('aria-pressed', state.sound === 'quiet');
  save();
  stop();
  if (round() && clipSound !== soundNow()) loadAudio();
};

// A menu that opens under its button. groups: [title, [[value, name], ...]]
function menu(button, groups, current, pick) {
  const open = () => {
    const panel = document.createElement('div');
    panel.className = 'menu';
    panel.setAttribute('role', 'menu');
    panel.innerHTML = groups.map(([title, items]) => (title ? `<p>${title}</p>` : '') + items.map(([value, name]) => `<button type="button" role="menuitemradio" tabindex="-1" data-value="${value}" aria-checked="${value === current()}">${esc(name)}</button>`).join('')).join('');
    button.after(panel);
    button.setAttribute('aria-expanded', 'true');
    // Keep it on the screen: line up with the button's right edge when the left one leaves no room.
    const from = button.getBoundingClientRect();
    if (from.left + panel.offsetWidth > document.documentElement.clientWidth - 12) panel.classList.add('right');
    panel.style.maxHeight = `${Math.max(180, innerHeight - from.bottom - (innerWidth <= 720 ? 100 : 24))}px`;
    const items = [...panel.querySelectorAll('button')], now = items.find(b => b.getAttribute('aria-checked') === 'true') ?? items[0];
    now.focus({ preventScroll: true });
    panel.scrollTop = now.offsetTop - panel.clientHeight / 2;
    const close = back => {
      document.removeEventListener('pointerdown', outside, true);
      button.setAttribute('aria-expanded', 'false');
      panel.remove();
      if (back) button.focus({ preventScroll: true });
    };
    const outside = e => { if (!panel.contains(e.target) && !button.contains(e.target)) close(false); };
    document.addEventListener('pointerdown', outside, true);
    button.close = close;
    panel.onclick = e => { const { value } = e.target.closest('button')?.dataset ?? {}; if (value) { close(true); if (value !== current()) pick(value); } };
    panel.onkeydown = e => {
      const i = items.indexOf(document.activeElement), to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: -1 }[e.key];
      if (to !== undefined) { e.preventDefault(); items.at(to % items.length).focus(); }
      if (e.key === 'Escape') close(true);
      if (e.key === 'Tab') close(false);
    };
  };
  button.onclick = () => button.getAttribute('aria-expanded') === 'true' ? button.close(true) : open();
}
menu($('songSet'), [['', [['popular', 'Popular songs'], ['all', 'All songs']]]], () => playsAll(state.band) ? 'all' : 'popular', value => setAll(value === 'all'));

$('home').onclick = $('current').onclick = () => { showBands(); scrollTo(0, 0); };
const pickable = [['Artists', 'artist'], ['Mixes', 'mix'], ['Playlists', 'list'], ['Greek', 'greek'], ['Years', 'year'], ['Genres', 'genre']]
  .map(([title, kind]) => [title, BANDS.filter(b => kind === 'greek' ? b.greek : b.kind === kind && !b.greek).map(b => [b.id, b.name])]);
menu($('statsBand'), [['', [['everything', 'Everything']]], ...pickable], () => statsOf, band => { statsOf = band; showStats(); });
menu($('songsBand'), pickable, () => state.band, band => { state.band = band; save(); showSongs(); });
$('bandList').onclick = e => { const b = e.target.closest('[data-band]'); if (b) { openBand(b.dataset.band); scrollTo(0, 0); } };
for (const [name, open] of Object.entries({ bands: showBands, game: () => state.band ? deal() : openBand(MIXED), songs: showSongs, stats: showStats }))
  document.querySelector(`nav [data-view=${name}]`).onclick = () => { open(); scrollTo(0, 0); };
$('openHelp').onclick = () => $('help').showModal();
document.addEventListener('click', async e => {
  if (e.target.closest('[data-close]') || e.target.matches('dialog')) e.target.closest('dialog').close();
  if (e.target.closest('[data-all]')) return setAll(true);
  const band = e.target.closest('[data-wipe]')?.dataset.wipe;
  if (band) return wipe(band);
  const kind = e.target.closest('[data-reset]')?.dataset.reset;
  if (!kind) return;
  const count = kind === 'all' ? 'every song' : 'the songs you missed';
  if (e.target.closest('#empty') || await ask(`Bring back ${count}?`, `They can come up again in ${bandName(state.band)} and everywhere else. Your stats stay.`, 'Bring back')) reset(kind);
});
document.addEventListener('keydown', e => {
  if (e.key !== ' ' || e.repeat || view !== 'game' || !round() || document.querySelector('dialog[open]') || e.target.closest('input, button, a, summary')) return;
  e.preventDefault();
  play();
});
window.addEventListener('storage', e => {
  if (e.key !== KEY) return;
  adopt(read());
});
// Another tab or device moved on: take its history, stay on the song that is on the screen.
function adopt(next) {
  const { band } = state, mine = round();
  stop();
  state = { ...next, band };
  if (mine) state.rounds[band] = mine;
  pools.clear();
  if (view === 'stats') return renderStats();
  if (view === 'bands' || !band) return showBands();
  render();
  if (view === 'songs') renderSongs();
  if (round() && round().id !== clipId) loadAudio();
}
new ResizeObserver(() => { if (round() && !source) drawWave(); }).observe($('wave'));
new ResizeObserver(slide).observe(document.querySelector('nav'));
addEventListener('scroll', () => document.body.classList.toggle('scrolled', scrollY > 8), { passive: true });

// Every visit starts on Browse. Play picks up where the player left off.
showBands();
