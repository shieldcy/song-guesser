// Rebuilds songs.js from Apple's public iTunes lookup. Run: node update-songs.mjs
// New release? Add the album to `albums` (name, id) or the track id to `singles`.
// When a song is on several albums, the first one listed wins.
// Song ids are saved in players' history, so don't change how they are made.
import { writeFileSync } from 'node:fs';

const NON_ALBUM = 'Non-album songs';
const ARTISTS = [
  {
    id: 'twenty-one-pilots', name: 'twenty one pilots', cover: 'Blurryface',
    albums: [['Twenty One Pilots', 1784341970], ['Vessel', 585128397], ['Blurryface', 974485462], ['Trench', 1422828208],
      ['Scaled And Icy', 1561836997], ['Clancy', 1733370881], ['Breach', 1827507396]],
    singles: [1624127964, 1152679212, 1507187886, 1543103936, 6763663964, 1876977596],
    // Kitchen Sink, Can't Help Falling In Love, Forest, Glowing Eyes, Lovely: not sold in the US store.
    abroad: { gb: [669698218, 675288996, 651405974, 669698217], jp: [895278175] },
  },
  {
    id: 'imagine-dragons', name: 'Imagine Dragons', cover: 'Evolve',
    albums: [['Night Visions', 1440855747], ['Smoke + Mirrors', 1440831203], ['Evolve', 1411625594], ['Origins', 1437948883],
      ['Mercury - Acts 1 & 2', 1617908569], ['LOOM', 1741841621], ['Reflections', 1791818110]],
    singles: [1589340880, 1589340967, 1589340974, 1589340978, 1589340980, 1589340981, 1589343187, 1589343192, 1589343199, 1589343204,
      1589343113, 1589343117, 1589343119, 1589343120, 1589343125, 1440819938, 1440820154, 1641822506, 1641822980, 1641822989, 1444872139,
      1445017361, 1068518729, 1125270047, 1445284787, 1396826754, 1704113653, 1769222793, 1789865862, 6842801178],
  },
  {
    id: 'taylor-swift', name: 'Taylor Swift', cover: 'Lover',
    albums: [['Taylor Swift', 1440913923], ["Fearless (Taylor's Version)", 1552791073], ["Speak Now (Taylor's Version)", 1690873457],
      ["Red (Taylor's Version)", 1589139584], ["1989 (Taylor's Version)", 1713845538], ['reputation', 1440933849], ['Lover', 1468058165],
      ['folklore', 1528112358], ['evermore', 1547315522], ['Midnights', 1689131527], ['The Tortured Poets Department', 1742057774],
      ['The Life of a Showgirl', 6814997249]],
    singles: [1440933117, 1440933128, 1440933315, 1440933319, 1440933329, 1440933335, 1440633184, 1440935930, 1445003702, 519566890,
      1443109059, 1676966710, 1676967228, 1440880860, 1490614800, 1490369895, 1496696600, 1580595320, 1608894952, 1631018071,
      1676967259, 1718576584, 1660283622, 1775581048, 6775527443],
  },
  {
    id: 'nothing-but-thieves', name: 'Nothing But Thieves', cover: 'Broken Machine',
    albums: [['Nothing But Thieves', 1016210775], ['Broken Machine', 1226033753], ['What Did You Think When You Made Me This Way?', 1433956952],
      ['Moral Panic', 1589232674], ['Dead Club City', 1756529916], ['Stray Dogs', 6772182868]],
    singles: [971825182, 1054127917, 1054126863, 1365566232, 1365565957, 1702758676],
    abroad: { jp: [1046437604] },
  },
  {
    id: 'coldplay', name: 'Coldplay', cover: 'A Head Full of Dreams',
    albums: [['Parachutes', 1122782080], ['A Rush of Blood to the Head', 1122775993], ['X&Y', 1123076757],
      ['Viva la Vida', 1122778377], ['Mylo Xyloto', 726372830], ['Ghost Stories', 829909653], ['A Head Full of Dreams', 1053933969],
      ['Kaleidoscope', 1248904974], ['Everyday Life', 1484143590], ['Music of the Spheres', 1576349937], ['Moon Music', 1770789137]],
    singles: [19917210, 19917214, 19917216, 697044082, 697044448, 695721403, 695721434, 699789661, 699789664, 885571967, 696805675,
      695500503, 695500505, 726126644, 700051073, 726148134, 693486589, 693488545, 697651321, 697651323, 1778492351, 699701749,
      693526009, 699704139, 1445315863, 1727765811, 892542298, 892542299, 1207120448, 1543976503, 1803662798],
  },
  {
    id: 'bts', name: 'BTS', cover: 'Map of the Soul: 7',
    albums: [['2 Cool 4 Skool', 1596528414], ['O!RUL8,2?', 1596529508], ['Skool Luv Affair', 1596533234], ['Dark & Wild', 1597016856],
      ['Wake Up', 948185423], ['The Most Beautiful Moment in Life, Pt. 1', 1596533063], ['The Most Beautiful Moment in Life, Pt. 2', 1597019562],
      ['Young Forever', 1598661880], ['Youth', 1147102999], ['Wings', 1596532477], ['You Never Walk Alone', 1596528839],
      ["Love Yourself: Her", 1596529064], ['Face Yourself', 1361622149], ["Love Yourself: Tear", 1598660934], ["Love Yourself: Answer", 1598730614],
      ['Map of the Soul: Persona', 1599171924], ['Map of the Soul: 7', 1599362484], ['Map of the Soul: 7 - The Journey', 1517969553],
      ['BE', 1596532185], ['BTS, The Best', 1570209078], ['Proof', 1627573936], ['Arirang', 1868481904]],
    singles: [1569282666, 1720121887, 1694730685, 1694730699, 1694730950, 1694730954, 1853276553, 1532817060, 1598661406, 1635463273,
      1655441868, 1687099530, 1690421575, 6777857413],
  },
];

// A public Apple Music playlist, read again on every run.
const PLAYLIST = { id: 'alternative-rock', name: 'Alternative Rock', url: 'https://music.apple.com/cy/playlist/alternative-rock/pl.u-RRbV08NFmyxG2p1' };

// Other versions of songs already on the list, plus skits and instrumental intros.
const SKIP = /\bskit\b|japanese ver|^(intro|outro)\.|^introduction : youth|^intro : (ringwanderung|calling)|osaka sun mix|\(elodie\)|be our guest|feelslikeimfallinginlive|^👋/i;
const SHORT = 90_000;
// Titles that can't be typed, with the names they are known by.
const NAMES = { '♡': 'Human Heart', '∞': 'Infinity Sign', '🌈': 'Alien Hits / Alien Radio', 'بنی آدم': 'Bani Adam' };
// Bracketed notes that aren't part of the title.
const NOTE = /\s*[([](?:(?:with|from) [^()[\]]*|[^()[\]]*(?:taylor.s version|from the vault|feat\.|music from|featured in|demo\b|bonus track|hidden track|version|remix|\bmix\b|edition|stripped|acoustic|piano|\blive\b|remaster|radio edit|itunes session|play it forward|starfield|fifty shades|laxed)[^()[\]]*)[)\]]/gi;

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function lookup(query) {
  for (let tries = 0; ; tries++) {
    const res = await fetch(`https://itunes.apple.com/lookup?${query}`).catch(() => null);
    if (res?.ok) return (await res.json()).results.filter(r => r.kind === 'song');
    if (tries === 5) throw new Error(`iTunes answered ${res?.status} for ${query}`);
    await sleep(6000);
  }
}

const key = s => s.normalize('NFD').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const slug = s => s.normalize('NFD').toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const clean = s => NAMES[s.trim()] ?? s.replace(NOTE, '').replace(/ : /g, ': ').replace(/’/g, "'").trim();

const songs = [];
for (const artist of ARTISTS) {
  const first = artist.id === 'twenty-one-pilots';
  const seen = new Set();
  const add = (track, album, country) => {
    // The first band shipped with plain ids and simpler titles. Keep both, so saved history still matches.
    const name = first ? track.trackName.replace(/\s*\(.*\)$/, '') : clean(track.trackName);
    const same = key(name).replace(/^(intro|outro|interlude|epilogue)(?=.{3})/, '');
    if (!same || seen.has(same)) return;
    seen.add(same);
    songs.push({
      id: first ? slug(name) : `${artist.id}/${slug(name)}`, artist: artist.id, name, album, year: track.releaseDate.slice(0, 4),
      track: track.trackId, url: track.previewUrl, link: track.trackViewUrl.replace(/&uo=\d+/, ''),
      ...(country && { country }), art: track.artworkUrl100.replace('100x100', '400x400'),
    });
  };

  for (const [album, id] of artist.albums) {
    const tracks = await lookup(`id=${id}&entity=song&limit=200`);
    if (!tracks.length) throw new Error(`${artist.name}: ${album} came back empty`);
    for (const t of tracks) if (t.previewUrl && (first || (t.trackTimeMillis >= SHORT && !SKIP.test(t.trackName)))) add(t, album);
  }
  for (const [country, ids] of Object.entries({ us: artist.singles, ...artist.abroad })) {
    const tracks = new Map((await lookup(`id=${ids.join(',')}&country=${country}`)).map(t => [t.trackId, t]));
    for (const id of ids) {
      if (!tracks.get(id)?.previewUrl) throw new Error(`${artist.name}: track ${id} has no preview in the ${country} store`);
      add(tracks.get(id), NON_ALBUM, country === 'us' ? undefined : country);
    }
  }
  console.log(artist.name, songs.filter(s => s.artist === artist.id).length);
}

async function playlistIds(url) {
  const page = await (await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (Macintosh) AppleWebKit/605.1.15 Safari/605.1.15' } })).text();
  const data = JSON.parse(page.match(/id="serialized-server-data">(.*?)<\/script>/s)?.[1] ?? 'null');
  const found = [];
  (function walk(value) {
    if (!value || typeof value !== 'object') return;
    if (value.artistName && value.contentDescriptor?.kind === 'song') found.push(+value.contentDescriptor.identifiers.storeAdamID);
    Object.values(value).forEach(walk);
  })(data);
  const ids = [...new Set(found)], expected = +page.match(/"trackCount":(\d+)/)?.[1];
  if (!ids.length || ids.length !== expected) throw new Error(`Read ${ids.length} of ${expected} playlist songs`);
  return ids;
}

const also = [];
{
  const ids = await playlistIds(PLAYLIST.url), found = new Map();
  for (const country of ['us', 'cy', 'gb']) {
    const missing = ids.filter(id => !found.has(id));
    if (!missing.length) break;
    for (const t of await lookup(`id=${missing.join(',')}&country=${country}`)) if (t.previewUrl) found.set(t.trackId, { t, country });
  }
  for (const id of ids) {
    if (!found.has(id)) throw new Error(`Playlist song ${id} has no preview`);
    const { t, country } = found.get(id), name = clean(t.trackName);
    const known = songs.find(s => ARTISTS.find(a => a.id === s.artist)?.name === t.artistName && key(s.name) === key(name));
    if (known) { also.push(known.id); continue; }
    songs.push({
      id: `${PLAYLIST.id}/${slug(t.artistName)}-${slug(name)}`, artist: PLAYLIST.id, by: t.artistName, name,
      album: t.collectionName.replace(/ - (Single|EP)$/, ''), year: t.releaseDate.slice(0, 4),
      track: t.trackId, url: t.previewUrl, link: t.trackViewUrl.replace(/&uo=\d+/, ''),
      ...(country !== 'us' && { country }), art: t.artworkUrl100.replace('100x100', '400x400'),
    });
  }
  console.log(PLAYLIST.name, ids.length, 'shared with a band:', also.join(', '));
}

if (new Set(songs.map(s => s.id)).size !== songs.length) throw new Error('Two songs share an id');
const artists = ARTISTS.map(({ id, name, cover }) => ({ id, name, cover: songs.find(s => s.artist === id && s.album === cover).art }));
const listed = songs.filter(s => s.artist === PLAYLIST.id);
artists.push({ id: PLAYLIST.id, name: PLAYLIST.name, various: true, also, cover: listed[0].art, covers: listed.slice(0, 4).map(s => s.art) });
writeFileSync(new URL('songs.js', import.meta.url),
  `// Generated by update-songs.mjs\nconst ARTISTS = ${JSON.stringify(artists)};\nconst SONGS = [\n${songs.map(s => JSON.stringify(s)).join(',\n')}\n];\n`);
console.log(`${songs.length} songs written`);
