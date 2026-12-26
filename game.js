'use strict';
const CLIPS = [0.3, 1, 2, 4, 10, 15];
const TRIES = CLIPS.length;
const BARS = 14;
const KEY = 'never-twice';
const RED = '#ec4333';

const $ = id => document.getElementById(id);
const byId = new Map(SONGS.map(s => [s.id, s]));
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const norm = s => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');

/* ---------- Saved history ----------
   played: songs out of the pile, id -> tries needed (0 = missed)
   log:    every finished round, kept when the pile is reset, used for stats */

const blank = () => ({ played: {}, log: [], daily: null, endless: null, mode: 'daily', seenHelp: false });
let canStore = true;
function read() {
  try { return { ...blank(), ...JSON.parse(localStorage.getItem(KEY)) }; }
  catch { return blank(); }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); canStore = true; }
  catch { canStore = false; }
  $('storageWarning').hidden = canStore;
}
let state = read();

/* ---------- Choosing songs ---------- */

const pad = n => String(n).padStart(2, '0');
const dateKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dayIndex = key => Date.parse(key + 'T00:00:00Z') / 864e5;

function hash(text) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return (h ^ (h >>> 13)) >>> 0;
}
const dailyOrder = SONGS.map(s => s.id).sort((a, b) => hash(a) - hash(b));
const sharedDaily = day => dailyOrder[day % dailyOrder.length];

const unplayed = () => SONGS.map(s => s.id).filter(id => !(id in state.played));
const open = round => round && !round.done && byId.has(round.id) && !(round.id in state.played) ? round.id : null;

function pickDaily() {
  const day = dayIndex(dateKey());
  const busy = open(state.endless);
  for (let i = 0; i < dailyOrder.length; i++) {
    const id = sharedDaily(day + i);
    if (!(id in state.played) && id !== busy) return { id, own: i > 0 };
  }
  return null;
}

function pickEndless() {
  const day = dayIndex(dateKey());
  const daily = open(state.daily);
  const pool = unplayed().filter(id => id !== daily);
  // Leave the coming week's daily songs alone while there is anything else to play.
  const coming = new Set(Array.from({ length: 8 }, (_, i) => sharedDaily(day + i)));
  const free = pool.filter(id => !coming.has(id));
  const from = free.length ? free : pool;
  return from.length ? { id: from[Math.floor(Math.random() * from.length)] } : null;
}

let view = 'game';
function show(next) {
  view = next;
  $('gameView').hidden = view !== 'game';
  $('songsView').hidden = view !== 'songs';
  const now = view === 'songs' ? $('openSongs') : document.querySelector(`[data-mode=${state.mode}]`);
  for (const b of document.querySelectorAll('nav button')) b === now ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
}

const round = () => state[state.mode];
const isCurrent = r => r && byId.has(r.id) && (r.done || !(r.id in state.played));

function openMode(mode, next = false) {
  stop();
  state.mode = mode;
  // Settle today's daily first, so Endless can never deal the same song.
  if (!isCurrent(state.daily) || state.daily.date !== dateKey()) {
    const pick = pickDaily();
    state.daily = pick && { ...pick, date: dateKey(), guesses: [], done: false, won: false };
  }
  if (mode === 'endless' && (next || !isCurrent(state.endless))) {
    const pick = pickEndless();
    state.endless = pick && { ...pick, guesses: [], done: false, won: false };
  }
  save();
  $('input').value = '';
  closeOptions();
  show('game');
  render();
  if (round()) loadAudio();
}

/* ---------- Audio ----------
   Clips are cut from decoded samples, so 0.3 s really is 0.3 s. */

let ctx, source, clip = null, clipId = null, startedAt = 0, frame = 0, failed = false;
const cache = new Map();

async function fetchClip(song) {
  const get = async url => {
    const res = await fetch(url);
    if (!res.ok) throw new Error(res.status);
    return res.arrayBuffer();
  };
  let data;
  try { data = await get(song.url); }
  catch {
    // Apple sometimes moves previews: ask for the current address.
    const res = await fetch(`https://itunes.apple.com/lookup?id=${song.track}&country=${song.country ?? 'us'}`);
    data = await get((await res.json()).results[0].previewUrl);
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

let peaks = { key: '', bars: [] };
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
    peaks = { key, bars };
  }
  const slot = w / peaks.bars.length, bar = Math.max(1.5, slot * 0.62);
  peaks.bars.forEach(({ t, heard, peak }, i) => {
    const tall = heard ? Math.max(4, peak * h) : 4;
    g.fillStyle = !heard ? '#3d3433' : time === null || time >= t[0] ? RED : '#7d7272';
    g.fillRect(i * slot + (slot - bar) / 2, (h - tall) / 2, bar, tall);
  });
}

/* ---------- Screen ---------- */

const circle = i => `<svg viewBox="0 0 40 40" aria-hidden="true"><use href="#c${i}"/></svg>`;

const verdictOf = (guess, answer) => {
  if (guess === null) return 'skip';
  if (guess === answer.id) return 'right';
  const album = byId.get(guess)?.album;
  return album === answer.album && album !== 'Non-album songs' ? 'album' : 'wrong';
};
const WORDS = { right: 'Correct', album: 'Right album', wrong: 'Wrong', skip: '' };
const seconds = n => `${n} ${n === 1 ? 'second' : 'seconds'}`;

function render() {
  const r = round(), left = unplayed().length;
  $('count').textContent = `${SONGS.length - left}/${SONGS.length}`;
  $('meter').style.width = `${(1 - left / SONGS.length) * 100}%`;
  $('game').hidden = !r;
  $('empty').hidden = !!r;
  if (!r) return renderEmpty(left);

  const answer = byId.get(r.id), marks = r.guesses.map(g => verdictOf(g, answer));
  $('tries').innerHTML = CLIPS.map((c, i) =>
    `<li class="${marks[i] ?? (i === marks.length && !r.done ? 'now' : '')}">${circle(i)}${c}s</li>`).join('');
  $('guesses').innerHTML = CLIPS.map((_, i) => {
    if (i >= marks.length) return `<li><span class="num">${i + 1}</span></li>`;
    const guess = r.guesses[i];
    return `<li class="done"><i class="sq ${marks[i]}"></i><b>${guess === null ? 'Skipped' : esc(byId.get(guess)?.name ?? guess)}</b><span>${WORDS[marks[i]]}</span></li>`;
  }).join('');
  $('form').hidden = r.done;
  const n = r.guesses.length;
  $('skip').textContent = n >= TRIES - 1 ? 'Give up' : `Skip, +${+(CLIPS[n + 1] - CLIPS[n]).toFixed(1)}s`;
  $('result').hidden = !r.done;
  if (r.done) renderResult(r, answer, marks, left);
  renderPlayer();
}

function renderPlayer() {
  const r = round();
  if (!r) return;
  $('play').disabled = !clip && !failed;
  $('play').setAttribute('aria-label', failed ? 'Try loading again' : source ? 'Stop' : 'Play clip');
  $('playIcon').setAttribute('d', source ? 'M6 5h4v14H6zM14 5h4v14h-4z' : 'M7 4l13 8-13 8z');
  $('status').textContent = failed ? "The clip didn't load. Check your connection and press play to try again."
    : !clip ? 'Loading the clip…'
    : r.done ? 'Play the whole preview'
    : `Try ${r.guesses.length + 1} of ${TRIES}. You can hear ${seconds(CLIPS[level()])}.`;
  if (!source) drawWave();
}

function renderResult(r, song, marks, left) {
  const n = r.guesses.length, daily = state.mode === 'daily';
  const verdict = !r.won ? 'Missed it.' : n === 1 ? 'Got it from 0.3 seconds.' : `Got it in ${n} tries.`;
  $('result').innerHTML = `
    <img src="${esc(song.art)}" alt="Cover of ${esc(song.album)}">
    <div><p class="verdict">${verdict}</p><h2>${esc(song.name)}</h2><p>${song.album === 'Non-album songs' ? 'Non-album song' : esc(song.album)}, ${song.year}</p></div>
    <div class="extra">
      <div class="row">
        <button class="solid" id="next">${daily ? 'Play Endless' : left ? 'Next song' : 'Continue'}</button>
        <button id="share">Copy result</button>
        <a href="${esc(song.link)}" target="_blank" rel="noopener">Apple Music</a>
      </div>
      <p class="note">${daily ? `<span id="countdown"></span>${r.own ? " You'd already played today's shared song, so this one was only for you." : ''}`
        : left ? `${left} ${left === 1 ? 'song' : 'songs'} left before anything repeats.` : 'That was the last one.'}</p>
    </div>`;
  $('next').onclick = () => openMode('endless', !daily);
  $('share').onclick = async e => {
    const icons = { right: '🟩', album: '🟨', wrong: '🟥', skip: '⬛' };
    const grid = marks.map(m => icons[m]).join('') + '⬜'.repeat(TRIES - marks.length);
    const site = location.protocol === 'https:' ? `\n${location.origin}${location.pathname}` : '';
    const title = daily ? `daily ${r.date}${r.own ? ' (my own song)' : ''}` : 'endless';
    try {
      await navigator.clipboard.writeText(`twenty one pilots Song Guesser, ${title}\n${grid} ${r.won ? n : 'X'}/${TRIES}${site}`);
      e.target.textContent = 'Copied';
    } catch { e.target.textContent = "Couldn't copy"; }
  };
  countdown();
}

function renderEmpty(left) {
  if (left) {
    const other = state.mode === 'daily' ? 'endless' : 'daily';
    const name = other === 'daily' ? 'Daily' : 'Endless';
    $('empty').innerHTML = `<h2>One song left</h2><p>It's waiting for you in ${name}.</p><button class="solid">Go to ${name}</button>`;
    $('empty').querySelector('button').onclick = () => openMode(other);
    return;
  }
  const missed = missedIds().length;
  $('empty').innerHTML = `<h2>You've played all ${SONGS.length} songs</h2>
    <p>You got ${SONGS.length - missed} and missed ${missed}. Your stats stay whatever you pick.</p>
    <div class="row">${missed ? `<button class="solid" data-reset="missed">Replay the ${missed} I missed</button>` : ''}<button data-reset="all">Start over with every song</button></div>`;
}

const missedIds = () => Object.keys(state.played).filter(id => byId.has(id) && !state.played[id]);
function reset(kind) {
  if (kind === 'missed') for (const id of missedIds()) delete state.played[id];
  else state.played = {};
  openMode('endless', !open(state.endless));
}

function countdown() {
  const el = $('countdown');
  if (!el) return;
  const now = new Date(), midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  const s = Math.max(0, Math.floor((midnight - now) / 1000));
  el.textContent = `Next daily song in ${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}.`;
}
function checkDay() {
  if (view === 'game' && state.mode === 'daily' && state.daily && state.daily.date !== dateKey()) openMode('daily');
  else countdown();
}

/* ---------- Your songs ---------- */

function streaks() {
  let best = 0, run = 0, last = null;
  for (const { d, r } of state.log.filter(x => x.m === 'daily')) {
    const day = dayIndex(d);
    run = r ? (last === day - 1 ? run + 1 : 1) : 0;
    last = day;
    best = Math.max(best, run);
  }
  return { best, now: last !== null && last >= dayIndex(dateKey()) - 1 ? run : 0 };
}

function renderSongs() {
  const { log, played } = state, wins = log.filter(x => x.r).length, streak = streaks();
  const dist = [1, 2, 3, 4, 5, 6, 0].map(n => [n, log.filter(x => x.r === n).length]);
  const max = Math.max(1, ...dist.map(d => d[1]));
  const albums = [...new Set(SONGS.map(s => s.album))];
  const missed = missedIds().length, total = Object.keys(played).length;
  $('songsBody').innerHTML = `
    <div class="numbers">
      <div><b>${log.length}</b><span>rounds</span></div>
      <div><b>${log.length ? Math.round(wins / log.length * 100) : 0}%</b><span>solved</span></div>
      <div><b>${streak.now}</b><span>day streak</span></div>
      <div><b>${streak.best}</b><span>best streak</span></div>
    </div>
    ${log.length ? `<div class="dist">${dist.map(([n, c]) => `<div>${n ? `Try ${n}` : 'Missed'}<i${c ? ` style="width:${c / max * 100}%"` : ' class="zero"'}>${c}</i></div>`).join('')}</div>` : ''}
    <div class="albums">${albums.map(album => {
      const all = SONGS.filter(s => s.album === album), done = all.filter(s => s.id in played);
      const pips = [...done.map(s => played[s.id] ? 'right' : 'wrong').sort(), ...Array(all.length - done.length).fill('')];
      return `<details><summary><img src="${esc(all[0].art.replace('400x400', '100x100'))}" alt="" loading="lazy"><strong>${esc(album)}</strong><span class="n">${done.length}/${all.length}</span><span class="pips">${pips.map(p => `<i class="sq ${p}"></i>`).join('')}</span></summary>
        <ul>${done.map(s => `<li>${esc(s.name)}<span>${played[s.id] ? `Try ${played[s.id]}` : 'Missed'}</span></li>`).join('') || '<li>Nothing played yet.</li>'}</ul></details>`;
    }).join('')}</div>
    ${total ? `<div class="row reset">${missed ? `<button data-reset="missed">Bring back the ${missed} I missed</button>` : ''}<button data-reset="all">Bring back every song</button></div>` : ''}`;
}

/* ---------- Guessing ---------- */

let options = [], active = -1;
const field = $('input'), list = $('options');

function showOptions() {
  const q = norm(field.value);
  const guessed = new Set(round().guesses);
  options = !q ? [] : SONGS.filter(s => !guessed.has(s.id) && (norm(s.name).includes(q) || norm(s.album).includes(q)))
    .sort((a, b) => rank(a, q) - rank(b, q) || a.name.localeCompare(b.name));
  active = options.length ? 0 : -1;
  list.innerHTML = options.map((s, i) => `<li role="option" id="opt${i}" data-i="${i}">${esc(s.name)}<small>${s.album === 'Non-album songs' ? 'Non-album' : esc(s.album)}</small></li>`).join('');
  list.hidden = !options.length;
  list.scrollTop = 0;
  field.setAttribute('aria-expanded', !list.hidden);
  markActive();
}
const rank = (s, q) => norm(s.name).startsWith(q) ? 0 : norm(s.name).includes(q) ? 1 : 2;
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
function choose(i) { field.value = options[i].name; closeOptions(); field.focus(); }

function take(guess) {
  const r = round();
  if (!r || r.done) return;
  stop();
  r.guesses.push(guess);
  if (guess === r.id || r.guesses.length >= TRIES) {
    r.done = true;
    r.won = guess === r.id;
    const tries = r.won ? r.guesses.length : 0;
    state.played[r.id] = tries;
    state.log.push({ id: r.id, r: tries, d: r.date ?? dateKey(), m: state.mode });
    field.blur();
  }
  field.value = '';
  closeOptions();
  save();
  render();
}

field.addEventListener('input', showOptions);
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
  const song = SONGS.find(s => norm(s.name) === norm(field.value));
  if (song && !round().guesses.includes(song.id)) return take(song.id);
  field.classList.remove('shake'); void field.offsetWidth; field.classList.add('shake');
  field.focus();
});
$('skip').onclick = () => take(null);
$('play').onclick = play;

/* ---------- Page ---------- */

for (const b of document.querySelectorAll('[data-mode]')) b.onclick = () => openMode(b.dataset.mode);
$('openSongs').onclick = () => { stop(); renderSongs(); show('songs'); scrollTo(0, 0); };
$('openHelp').onclick = () => $('help').showModal();
document.addEventListener('click', e => {
  if (e.target.closest('[data-close]') || e.target.matches('dialog')) e.target.closest('dialog').close();
  const kind = e.target.closest('[data-reset]')?.dataset.reset;
  if (kind && (e.target.closest('#empty') || confirm(kind === 'all' ? 'Every song can come up again. Your stats stay.' : 'The songs you missed can come up again. Your stats stay.'))) reset(kind);
});
document.addEventListener('keydown', e => {
  if (e.key !== ' ' || e.repeat || view !== 'game' || !round() || document.querySelector('dialog[open]') || e.target.closest('input, button, a, summary')) return;
  e.preventDefault();
  play();
});
window.addEventListener('storage', e => {
  if (e.key !== KEY) return;
  // Another tab moved on: take its history, stay on this tab's mode.
  const { mode } = state;
  stop();
  state = { ...read(), mode };
  render();
  if (view === 'songs') renderSongs();
  if (round() && round().id !== clipId) loadAudio();
});
new ResizeObserver(() => { if (round() && !source) drawWave(); }).observe($('wave'));
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkDay(); });
setInterval(checkDay, 1000);

openMode(state.mode);
if (!state.seenHelp) { state.seenHelp = true; save(); $('help').showModal(); }
