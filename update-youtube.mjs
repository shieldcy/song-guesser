// Finds the YouTube video and its views for the songs that come up by default, and saves them in extras.js.
// Reads search results with yt-dlp (https://github.com/yt-dlp/yt-dlp). Nothing is downloaded. The hints in extras.js stay.
// Usage: node update-youtube.mjs, or with files of earlier search results to use those instead.
// node update-youtube.mjs new: only looks up the songs that are new in songs.js, and leaves the rest as it is.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const read = name => readFileSync(new URL(name, import.meta.url), 'utf8');
const { SONGS, ARTISTS, PLAYLISTS, greekSound } = new Function(`${read('songs.js')}${read('greek.js')};return { SONGS, ARTISTS, PLAYLISTS, greekSound }`)();
const target = new URL('extras.js', import.meta.url);
const { HINTS, YOUTUBE: BEFORE } = existsSync(target) ? new Function(`${read('extras.js')};return { HINTS, YOUTUBE }`)() : { HINTS: {}, YOUTUBE: {} };
const onlyNew = process.argv[2] === 'new';

const listed = new Set(PLAYLISTS.flatMap(p => p.ids)), names = new Map(ARTISTS.map(a => [a.id, a.name]));
const singer = s => s.by ?? names.get(s.artist), query = s => `${singer(s)} ${s.name}`;
const songs = SONGS.filter(s => s.popular || listed.has(s.id) || ['twenty-one-pilots', 'bts'].includes(s.artist)).filter(s => !onlyNew || !BEFORE[s.id]);

let files = process.argv.slice(onlyNew ? 3 : 2);
if (!files.length) {
  const folder = mkdtempSync(join(tmpdir(), 'youtube-'));
  writeFileSync(join(folder, 'searches.txt'), [...new Set(songs.map(s => `ytsearch8:${query(s)}`))].join('\n'));
  const out = execFileSync('yt-dlp', ['--flat-playlist', '--ignore-errors', '--no-warnings', '--print', '%(playlist_id)s\t%(id)s\t%(view_count)s\t%(duration)s\t%(channel)s\t%(title)s', '-a', join(folder, 'searches.txt')], { maxBuffer: 1e9, encoding: 'utf8' });
  files = [join(folder, 'found.tsv')];
  writeFileSync(files[0], out);
}
const found = new Map();
for (const line of files.flatMap(f => readFileSync(f, 'utf8').split('\n'))) {
  const [q, id, views, length, channel, title] = line.split('\t');
  if (!title || !/^[\w-]{11}$/.test(id) || !(+views > 0)) continue;
  if (!found.has(q)) found.set(q, []);
  if (!found.get(q).some(v => v.id === id)) found.get(q).push({ id, views: +views, length: +length, channel, title });
}

const flat = s => s.toLowerCase().normalize('NFD').replace(/&/g, 'and').replace(/\$/g, 's').replace(/[^\p{L}\p{N}]/gu, '');
// Whole words only, so "EoO" isn't found inside "video oficial". Long titles may be spelled as one word.
const spaced = s => ` ${s.toLowerCase().normalize('NFD').replace(/[\p{M}'’.]/gu, '').replace(/&/g, 'and').replace(/\$/g, 's').split(/[^\p{L}\p{N}]+/u).filter(Boolean).join(' ')} `;
const has = (title, name) => title.includes(name) || (name.length > 9 && title.replace(/ /g, '').includes(name.replace(/ /g, '')));
const OTHER = /\bcovers?\b|karaoke|reaction|tutorial|lesson|\bremix|instrumental|sped up|slowed|nightcore|\b8d\b|\bhours?\b|full album|mashup|parody|tribute|\blive\b|ζωντανά|διασκευή|καραόκε/i;
function best(song) {
  const plain = song.name.replace(/\s*[([].*?[)\]]/g, '').replace(/,? pt\.? \d+$/i, '').trim() || song.name, sounds = s => ` ${greekSound(s)} `;
  // For a Greek singer the surname has to be there: there are many called Νίκος.
  const words = song.greek && song.artist ? greekSound(singer(song)).split(' ').slice(-1) : song.greek ? greekSound(singer(song)).split(' ').filter(w => w.length > 2) : singer(song).split(/\s*[,&]\s*|\s+(?:x|feat\.?|featuring|with)\s+/i).map(w => flat(w.replace(/^the /i, ''))).filter(Boolean);
  // "Baby" shouldn't match every title by Lil Baby.
  const own = singer(song).split(/\s*[,&]\s*/).map(spaced), without = title => own.reduce((t, name) => name === spaced(plain) ? t : t.replace(name, ' '), title);
  const fits = (found.get(query(song)) ?? []).filter(v => v.length >= 60 && v.length <= 900
    && (song.greek ? has(sounds(v.title), sounds(plain)) : has(without(spaced(v.title)), spaced(plain)))
    && words.some(w => (song.greek ? greekSound(`${v.title} ${v.channel}`) : flat(`${v.title} ${v.channel}`)).includes(w)));
  // BTS have both "Stay" and "Stay Gold": a video of the longer one isn't a video of this one.
  const same = song.greek ? sounds : spaced, longer = SONGS.filter(s => singer(s) === singer(song) && same(s.name) !== same(plain) && same(s.name.replace(/\s*[([].*?[)\]]/g, '')).trim() !== same(plain).trim() && same(s.name).includes(same(plain))).map(s => same(s.name.replace(/\s*[([].*?[)\]]/g, '')));
  const exact = fits.filter(v => !longer.some(name => name.trim() && same(v.title).includes(name)));
  const usual = exact.filter(v => !OTHER.test(v.title) || OTHER.test(song.name));
  return (usual.length ? usual : exact).sort((a, b) => b.views - a.views);
}
// Some owners don't let their videos play on other sites.
const plays = async id => (await fetch(`https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=${id}`).catch(() => null))?.ok ?? false;

const YOUTUBE = onlyNew ? { ...BEFORE } : {}, missing = [], jobs = [...songs];
await Promise.all(Array.from({ length: 8 }, async () => {
  for (let song; song = jobs.shift();) {
    const list = best(song);
    let video = null;
    for (const v of list.slice(0, 3)) if (await plays(v.id)) { video = v; break; }
    // The views are those of the most watched one, even when another has to be shown.
    if (video) YOUTUBE[song.id] = [video.id, list[0].views]; else missing.push(song.id);
  }
}));
const lines = object => Object.keys(object).sort().map(k => `${JSON.stringify(k)}:${JSON.stringify(object[k])}`).join(',\n');
writeFileSync(target, `// YOUTUBE is generated by update-youtube.mjs: [video, views on that day]. HINTS are written by hand.\nconst YOUTUBE = {\n${lines(YOUTUBE)}\n};\nconst HINTS = {\n${lines(HINTS)}\n};\n`);
console.log(`${songs.length - missing.length} of ${songs.length} songs have a video`);
if (missing.length) console.log('Without:', missing.slice(0, 60).join(', '));
