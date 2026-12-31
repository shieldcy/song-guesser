'use strict';
/* Colors, symbols and backgrounds.
   accent: buttons, waveform and highlights. glow: the second, softer background color.
   motif:  the drawing used for the logo, the six tries and the background. */
const LOOK = {
  // Artists follow the cover shown in the app.
  'twenty-one-pilots': { accent: '#ec4333', glow: '#ec4333', motif: 'circles' },
  'imagine-dragons': { accent: '#f58a3c', glow: '#3f7fd0', motif: 'prism' },
  'taylor-swift': { accent: '#f2a0c4', glow: '#7fb4e8', motif: 'heart' },
  'nothing-but-thieves': { accent: '#dcb676', glow: '#8a7350', motif: 'cracks' },
  'coldplay': { accent: '#52c1ea', glow: '#c4559e', motif: 'flower' },
  'bts': { accent: '#b18cf5', glow: '#4f7fe0', motif: 'seven' },
  'the-beatles': { accent: '#e9e2d0', glow: '#5b8fb8', motif: 'crossing' },      // Abbey Road
  'johnny-cash': { accent: '#ee7a35', glow: '#7a2f1c', motif: 'flame' },          // Ring of Fire
  'bruno-mars': { accent: '#e9bd55', glow: '#a03f5c', motif: 'gem' },             // 24K Magic
  'u2': { accent: '#d8b384', glow: '#6b5a48', motif: 'tree' },                    // The Joshua Tree
  'snow-patrol': { accent: '#a9d3ee', glow: '#4f74a8', motif: 'snow' },
  'lp': { accent: '#e06a6a', glow: '#5a4a70', motif: 'vinyl' },
  'eric-clapton': { accent: '#7fa8e8', glow: '#8a5a3c', motif: 'guitar' },
  // Greek artists take theirs from a song everyone knows.
  'alkinoos-ioannidis': { accent: '#d9b98c', glow: '#5a7f9c', motif: 'road' },    // Προσκυνητής
  'vasilis-papakonstantinou': { accent: '#e8574a', glow: '#5c2a3a', motif: 'bolt' },
  'christos-thivaios': { accent: '#b9b6ee', glow: '#4a5a9c', motif: 'moon' },     // Ο Άμλετ της Σελήνης
  'miltos-pashalidis': { accent: '#5fb6c4', glow: '#3a5a86', motif: 'anchor' },   // Βυθισμένες άγκυρες
  'giannis-kotsiras': { accent: '#e6dcc2', glow: '#7a86b8', motif: 'wings' },     // Φύλακας άγγελος
  'eleonora-zouganeli': { accent: '#ee7f98', glow: '#7a4aa0', motif: 'card' },    // Κόψε και μοίρασε
  'lavrentis-machairitsas': { accent: '#6fa9dd', glow: '#3f6a6e', motif: 'ship' }, // Μικρός Τιτανικός
  'natassa-bofiliou': { accent: '#e86f86', glow: '#8a5a9c', motif: 'heart' },     // Η καρδιά πονάει όταν ψηλώνει
  'sokratis-malamas': { accent: '#cfa25a', glow: '#7a4a3a', motif: 'crown' },     // Πριγκιπέσα
  'dimitris-mitropanos': { accent: '#e0556a', glow: '#3f6a4c', motif: 'rose' },   // Ρόζα
  'notis-sfakianakis': { accent: '#d59a5a', glow: '#5f7fb0', motif: 'bird' },     // Ο αετός
  'paschalis-terzis': { accent: '#8fb0cc', glow: '#5a5f86', motif: 'rain' },      // Παλιόκαιρος
  'stavento': { accent: '#6fc7d9', glow: '#4a6a9c', motif: 'wind' },              // The name is Italian for wind
  'natasa-theodoridou': { accent: '#dcd6f0', glow: '#6a5aa0', motif: 'fullmoon' }, // Φεγγάρι
  'pantelis-pantelidis': { accent: '#dba24e', glow: '#6a3f2c', motif: 'glass' },  // Αλκοολικές οι νύχτες
  'giorgos-mazonakis': { accent: '#d9585a', glow: '#3f6a50', motif: 'dress' },    // Το Gucci φόρεμα
  'nikos-makropoulos': { accent: '#9fb8d8', glow: '#54506e', motif: 'clock' },    // Πήγε 11
  'sakis-rouvas': { accent: '#6f9cf0', glow: '#8a4a7c', motif: 'mic' },           // Shake It
  'konstantinos-argiros': { accent: '#e3c27a', glow: '#4a7aa8', motif: 'bell' },  // Καμπάνες
  'despina-vandi': { accent: '#e59ad0', glow: '#5a4aa0', motif: 'nightflower' },  // Νυχτολούλουδο
  'anna-vissi': { accent: '#ef6a5a', glow: '#8a3a5c', motif: 'rails' },           // Τρένο
  'nikos-oikonomopoulos': { accent: '#7fcfa8', glow: '#3f6a7c', motif: 'ticket' }, // Εισιτήριο ένα
  'michalis-hatzigiannis': { accent: '#d6a27c', glow: '#5a7a9c', motif: 'cup' },  // Βάλε ένα καφέ
  'nikos-xilouris': { accent: '#c98f56', glow: '#3f6a8a', motif: 'lyra' },        // The Cretan lyra
  'greek-loved': { accent: '#ee8a8a', glow: '#5a6aa8', motif: 'heart' },
  'greek-entechna': { accent: '#d9a866', glow: '#4f7a9c', motif: 'bouzouki' },
  'greek-ballads': { accent: '#eab07a', glow: '#8a4a6c', motif: 'candle' },
  'greek-rock': { accent: '#79b0ea', glow: '#a0483c', motif: 'guitar' },
  mixed: { accent: '#efe9e6', glow: '#7a6fd0', motif: 'rings' },
  custom: { accent: '#a5dccb', glow: '#6a78c8', motif: 'sliders' },

  'alternative-rock': { accent: '#cfc46a', glow: '#5c7f8a', motif: 'pick' },
  'alternative-best': { accent: '#e58a5c', glow: '#4d6fa8', motif: 'amp' },
  'indie-rock': { accent: '#8fc7b0', glow: '#a86a4a', motif: 'guitar' },
  'pop-hits': { accent: '#ff8fae', glow: '#5fa8e0', motif: 'bubbles' },
  'mainstream-hits': { accent: '#f0c95c', glow: '#8a5fd0', motif: 'crown' },
  'viral-hits': { accent: '#6fe0a0', glow: '#c44f9a', motif: 'signal' },
  'todays-hits': { accent: '#ff7a8a', glow: '#8060d8', motif: 'chart' },
  'rock-classics': { accent: '#e0733f', glow: '#7d3b2c', motif: 'vinyl' },
  'dance-hits': { accent: '#58d6d0', glow: '#c44fc0', motif: 'ball' },
  'movie-hits': { accent: '#e5cf9a', glow: '#8c3040', motif: 'film' },
  'k-pop-hits': { accent: '#ff93cf', glow: '#5cb8e8', motif: 'star' },
  'indie-anthems': { accent: '#a9c97c', glow: '#c08a50', motif: 'daisy' },
  'latin-hits': { accent: '#ff9b52', glow: '#d23f6c', motif: 'sun' },

  'era-1970': { accent: '#e7a042', glow: '#a4502c', motif: 'arcs' },
  'era-1980': { accent: '#ff70b8', glow: '#4e62e0', motif: 'horizon' },
  'era-1990': { accent: '#5fcbb0', glow: '#a45cc4', motif: 'cassette' },
  'era-2000': { accent: '#a9c4da', glow: '#5f7fb8', motif: 'cd' },
  'era-2010': { accent: '#74b4f8', glow: '#d06a90', motif: 'headphones' },
  'era-2020': { accent: '#bfa0f6', glow: '#4bb09c', motif: 'waves' },
  year: { accent: '#f3d271', glow: '#c46878', motif: 'spark' },

  'genre-rock': { accent: '#e8604c', glow: '#7a4030', motif: 'bolt' },
  'genre-alternative': { accent: '#cfc46a', glow: '#5c7f8a', motif: 'pick' },
  'genre-pop': { accent: '#ff8fae', glow: '#5fa8e0', motif: 'bubbles' },
  'genre-dance': { accent: '#58d6d0', glow: '#c44fc0', motif: 'ball' },
  'genre-latin': { accent: '#ff9b52', glow: '#d23f6c', motif: 'sun' },
  'genre-k-pop': { accent: '#ff93cf', glow: '#5cb8e8', motif: 'star' },
};
const lookOf = id => LOOK[id] ?? LOOK.year;

const line = d => `<path d="${d}"/>`;
const ring = (r, x = 20, y = 20) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
const dot = (r, x, y) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor" stroke="none"/>`;
const box = (x, y, w, h, r = 3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
const at = (r, turn, x = 20, y = 20) => `${(x + r * Math.sin(turn * 2 * Math.PI)).toFixed(1)} ${(y - r * Math.cos(turn * 2 * Math.PI)).toFixed(1)}`;
const times = (n, f) => Array.from({ length: n }, (_, k) => f(k)).join('');

const SHAPES = {
  heart: 'M20 36C8 28 3 21 3 14A9 9 0 0 1 20 10 9 9 0 0 1 37 14C37 21 32 28 20 36z',
  seven: 'M5 5H35V11L22 36H13L25 13H5z',
  bolt: 'M23 3L7 23H18L15 37 33 16H21z',
  glass: 'M8 4H32L28.5 36H11.5z',
  dress: 'M14 3L16 9Q20 12 24 9L26 3 29 13 24.5 20 35 37H5L15.5 20 11 13z',
  bell: 'M20 4C12 4 10 11 10 18 10 25 8 28 5 31H35C32 28 30 25 30 18 30 11 28 4 20 4z',
  star: `M${times(10, k => `${k ? 'L' : ''}${at(k % 2 ? 8.5 : 18.5, k / 10, 20, 21)}`)}z`,
};
document.querySelector('#shapes').innerHTML = Object.entries(SHAPES).map(([id, d]) => `<clipPath id="${id}"><path d="${d}"/></clipPath>`).join('');
// An outline that fills with stripes, one more for every try.
const filled = (shape, i) => line(SHAPES[shape]) + `<g clip-path="url(#${shape})">${line(times(i, k => `M0 ${33 - k * 5.4}h40`))}</g>`;

// Each symbol gains detail as the clip gets longer: i goes from 0 to 5.
const MOTIFS = {
  circles: i => `<use href="#c${i}"/>`,
  prism: i => line(times(i + 2, k => `M20 3L${(4 + 32 * k / (i + 1)).toFixed(1)} 37`)),
  heart: i => filled('heart', i),
  cracks: i => line('M23 2L17 11 22 17 15 26 20 31 17 38' + ['M17 11L9 8 3 11', 'M22 17L30 14 37 18', 'M15 26L8 27 4 34', 'M20 31L28 33 35 30', 'M30 14L32 6 37 3'].slice(0, i).join('')),
  flower: i => ring(9) + times(i + 1, k => { const [x, y] = at(9, k / 6).split(' '); return ring(9, x, y); }),
  seven: i => filled('seven', i),
  rings: i => `<g stroke-width="1.700">${times(i + 1, k => ring(18 - k * 3))}</g>`,
  crown: i => line('M6 28L3 11 12 18 20 6 28 18 37 11 34 28z') + line(times(i, k => `M${8 + k * 6} 34v.1`)),
  signal: i => dot(3, 20, 20) + line(times(i + 1, k => { const s = k >> 1, r = 7.500 + s * 5, x = r * 0.72, y = r * 0.69; return k % 2 ? `M${20 - x} ${20 - y}A${r} ${r} 0 0 0 ${20 - x} ${20 + y}` : `M${20 + x} ${20 - y}A${r} ${r} 0 0 1 ${20 + x} ${20 + y}`; })),
  sliders: i => times(6, k => { const x = 5 + k * 6, y = [24, 12, 28, 16, 22, 10][k]; return k <= i ? line(`M${x} 5V${y - 3}M${x} ${y + 3}V35`) + ring(2.6, x, y) : line(`M${x} 5V35`); }),
  pick: i => line('M20 37C14 33 4 19 4 11 4 5 12 3 20 3s16 2 16 8c0 8-10 22-16 26z') + line(times(i, k => { const half = [13, 12.5, 10, 7, 3.5][k]; return `M${20 - half} ${9 + k * 5}h${half * 2}`; })),
  amp: i => box(4, 4, 32, 33, 4) + line('M4 14H36') + ring(8.500, 20, 25.500) + (i > 4 ? ring(3.500, 20, 25.500) : '') + line(times(Math.min(i + 1, 5), k => `M${10 + k * 5} 9v.1`)),
  guitar: i => line('M22 16C19 12 13 13 13 18 13 21 6 21 5 28 4 34 9 37 14 35 20 34 19 27 22 27 27 27 28 21 24 18zM23 17L35 5M33 3L37 7') + line(times(i, k => `M${25 + k * 2} ${12.600 - k * 2}l2.400 2.400`)) + ring(2.600, 14.500, 26),
  crossing: i => line('M12 4L3 36M28 4L37 36') + `<g stroke-width="3">${line(times(i + 1, k => { const y = 34 - k * 5.4, half = 13.2 - k * 1.500; return `M${20 - half} ${y}h${half * 2}`; }))}</g>`,
  flame: i => line('M20 37C10 37 6 30 8 23 9 19 12 17 13 12 16 14 17 17 17 19 20 15 21 9 19 3 27 7 34 16 33 26 32 33 27 37 20 37z') + line(times(i, k => `M${13 + k * 3.500} ${33 - (k % 2) * 3}v-${4 + (k * 2) % 5}`)),
  gem: i => line('M11 6H29L37 16 20 36 3 16z') + ['M3 16H37', 'M11 6L14 16 20 36', 'M29 6L26 16 20 36', 'M14 16L20 6 26 16', 'M20 6V16'].slice(0, i).map(line).join(''),
  tree: i => line('M20 37V20M12 37H28') + ['M20 26C14 26 10 22 10 16', 'M20 24C26 24 30 20 30 14', 'M20 20C20 14 18 10 16 6', 'M20 20C21 15 24 11 26 7', 'M10 16L6 13M10 16L12 11'].slice(0, i).map(line).join('') + [[20, 18], [10, 14], [30, 12], [16, 5], [27, 6], [6, 12]].slice(0, i + 1).map(([x, y]) => ring(2.4, x, y)).join(''),
  snow: i => line(times(6, k => `M20 20L${at(18, k / 6)}`)) + [[11, 0], [6, 0], [7, 1], [13, 1], [16, 1]].slice(0, i).map(([r, between]) => line(times(6, n => between ? `M${at(r, (n + 0.5) / 6)}L${at(r + 1.800, (n + 0.5) / 6)}` : `M${at(r + 4, n / 6 - 0.045)}L${at(r, n / 6)}L${at(r + 4, n / 6 + 0.045)}`))).join(''),
  road: i => line('M4 37L17 16M36 37L23 16M2 16H38M12 16A8 8 0 0 1 28 16') + line(times(i, k => `M20 ${36 - k * 4}v-1.800`)),
  anchor: i => ring(3.400, 20, 6) + line('M20 9.400V36M5 24C6 32 12 36 20 36S34 32 35 24') + line(times(i, k => [`M12 15H28`, 'M5 24L2 28', 'M35 24L38 28', 'M5 24L9 27', 'M35 24L31 27'][k])),
  wings: i => line('M20 34V14M20 14C16 6 9 4 3 5 3 14 8 24 20 28M20 14C24 6 31 4 37 5 37 14 32 24 20 28') + line(times(i, k => `M${18 - k * 0.400} ${16 + k * 2.400}L${7 + k * 1.500} ${9 + k * 3}M${22 + k * 0.400} ${16 + k * 2.400}L${33 - k * 1.500} ${9 + k * 3}`)),
  card: i => box(8, 3, 24, 34, 4) + line('M20 11C15 16 13 19 13 21.500A3.600 3.600 0 0 0 20 23 3.600 3.600 0 0 0 27 21.500C27 19 25 16 20 11zM20 23V28') + ['M12 8h.1', 'M28 32h.1', 'M28 8h.1', 'M12 32h.1', 'M16 32H24'].slice(0, i).map(line).join(''),
  ship: i => line('M4 23H36L32 32H9z') + ['M12 23V16H29V23', 'M16 16V8M16 8H20V16', 'M24 16V8H28V16', 'M2 37q4.500-4 9 0t9 0 9 0 9 0', 'M15 27.500h.1M20.500 27.500h.1M26 27.500h.1'].slice(0, i).map(line).join(''),
  rose: i => ring(3, 20, 14) + line('M20 25V38') + ['M14 14A6.500 6.500 0 0 1 26 12', 'M27 13A7.500 7.500 0 0 1 16 21', 'M12 18A9.500 9.500 0 0 1 14 6.500', 'M29 8A10.500 10.500 0 0 1 24 24.500', 'M20 33C14 33 11 30 10 27 15 26 19 28 20 33M20 31C25 31 28 28 29 25 25 24 21 26 20 31'].slice(0, i).map(line).join(''),
  bird: i => line('M2 12C9 9 15 12 20 20 25 12 31 9 38 12M20 20V27M16 32L20 27 24 32') + line(times(i, k => { const x = 4 + k * 2.800, y = 13 + k * 1.200; return `M${x} ${y}l${1.500 + k * 0.300} ${8 - k}M${40 - x} ${y}l-${1.500 + k * 0.300} ${8 - k}`; })),
  rain: i => line('M10 23A7 7 0 0 1 10 9 10 10 0 0 1 29 8 7.500 7.500 0 0 1 30 23z') + line(times(i + 1, k => `M${10 + k * 4.200} ${28 + (k % 2) * 2}l-1.600 5`)),
  bouzouki: i => line('M20 18C13 18 10 24 10 29 10 34 14 38 20 38S30 34 30 29C30 24 27 18 20 18zM18 18V5M22 18V5M16 2H24V6H16z') + ring(2.600, 20, 28) + line(times(i, k => `M18 ${16 - k * 2.200}h4`)),
  candle: i => box(14, 17, 12, 20, 2) + line('M20 17V13M20 13C16 11 17 7 20 2 23 7 24 11 20 13z') + line(times(i, k => [`M10 9L7 7`, 'M30 9L33 7', 'M10 14H6', 'M30 14H34', 'M17 21V26'][k])),
  moon: i => line('M25 4A16.500 16.500 0 1 0 36 26 13.500 13.500 0 0 1 25 4z') + line(times(i, k => { const [x, y] = [[33, 10], [28, 17], [37, 17], [35, 3], [6, 5]][k]; return `M${x - 1.800} ${y}h3.600M${x} ${y - 1.800}v3.600`; })),
  chart: i => line(times(6, k => `M${5 + k * 6} 35V${k <= i ? 27 - k * 4.4 : 33}`)),
  vinyl: i => ring(18) + dot(2.4, 20, 20) + `<g stroke-width="1.300">${times(i, k => ring(15 - k * 2.300))}</g>`,
  ball: i => ring(18) + ['M2 20H38', 'M20 2V38', 'M5 11H35', 'M5 29H35', 'M20 2A11 18 0 0 0 20 38A11 18 0 0 0 20 2'].slice(0, i).map(line).join(''),
  film: i => box(3, 5, 34, 30, 4) + line('M11 5V35M29 5V35') + line(times(i + 1, k => `M6.6 ${9.4 + k * 4.3}h.8M32.600 ${9.4 + k * 4.3}h.8`)),
  star: i => filled('star', i),
  daisy: i => ring(4) + times(i + 3, k => `<ellipse cx="20" cy="9.500" rx="4" ry="6.500" transform="rotate(${360 * k / (i + 3)} 20 20)"/>`),
  sun: i => ring(8) + line(times(i + 5, k => `M${at(12, k / (i + 5))}L${at(18.5, k / (i + 5))}`)),
  arcs: i => `<g stroke-width="1.700">${line(times(i + 1, k => `M${2 + k * 2.900} 30A${18 - k * 2.900} ${18 - k * 2.900} 0 0 1 ${38 - k * 2.900} 30`))}</g>`,
  horizon: i => ring(18) + `<g clip-path="url(#disc)">${line(times(i + 1, k => `M0 ${34 - k * 4}h40`))}</g>`,
  cassette: i => box(2, 7, 36, 26, 4) + ring(4, 13, 18) + ring(4, 27, 18) + line(times(i + 1, k => `M${10 + k * 4} 28v.1`)),
  cd: i => ring(18) + ring(4) + line(times(i + 1, k => `M${at(8, 0.04 + k * 0.05)}L${at(14, 0.04 + k * 0.05)}`)),
  headphones: i => line('M6 25V20A14 14 0 0 1 34 20V25') + box(3, 24, 7, 12) + box(30, 24, 7, 12) + `<g stroke-width="1.6">${line(times(i + 1, k => { const h = [5, 9, 6, 11, 7, 4][k]; return `M${14 + k * 2.400} ${29 - h / 2}v${h}`; }))}</g>`,
  waves: i => ring(18) + `<g clip-path="url(#disc)">${line(times(i + 1, k => `M0 ${(20 + (k - i / 2) * 5.400).toFixed(1)}q5-5 10 0t10 0 10 0 10 0`))}</g>`,
  spark: i => times(i + 1, k => { const [x, y, r] = [[17, 21, 13], [33, 8, 6], [34, 32, 5], [6, 6, 4.500], [5, 35, 4], [36, 20, 3.500]][k], s = r * 0.18; return line(`M${x} ${y - r}Q${x + s} ${y - s} ${x + r} ${y}Q${x + s} ${y + s} ${x} ${y + r}Q${x - s} ${y + s} ${x - r} ${y}Q${x - s} ${y - s} ${x} ${y - r}z`); }),
  bolt: i => filled('bolt', i),
  glass: i => filled('glass', i),
  dress: i => filled('dress', i),
  bell: i => line(SHAPES.bell) + `<g clip-path="url(#bell)">${line(times(i, k => `M0 ${26.5 - k * 4.3}h40`))}</g>` + dot(2.4, 20, 36),
  wind: i => line(['M3 20H26A5 5 0 1 0 21 15', 'M3 26H31A5 5 0 1 1 26 31', 'M3 14H12A4.5 4.5 0 1 0 7.5 9.5', 'M3 32H19', 'M9 38H23', 'M23 5H36'].slice(0, i + 1).join('')),
  fullmoon: i => ring(18) + times(i + 1, k => ring(...[[5, 14, 14], [3.5, 27, 23], [2.5, 26, 11], [3, 15, 28], [1.5, 20, 20], [1.5, 24, 32]][k])),
  clock: i => ring(18) + line(`M20 20V9M20 20L${at(8, (i + 7) / 12)}` + times(i + 1, k => `M${at(14.5, k / 6)}L${at(17, k / 6)}`)),
  mic: i => ring(9, 20, 13) + line('M8 14A12 12 0 0 0 32 14M20 26V36M13 36H27' + times(i, k => { const y = 7 + k * 3, half = Math.sqrt(81 - (y - 13) ** 2); return `M${(20 - half).toFixed(1)} ${y}h${(half * 2).toFixed(1)}`; })),
  nightflower: i => times(i + 1, k => `<g transform="rotate(${k * 60} 20 20)">${line('M20 17C13 13 15 6 20 2 25 6 27 13 20 17z')}</g>`) + dot(2.4, 20, 20),
  rails: i => line('M16 3L6 37M24 3L34 37' + times(i + 1, k => { const y = [35, 29, 23.5, 18, 13, 8.5][k], half = 6 + (y - 3) * 0.3; return `M${(20 - half).toFixed(1)} ${y}h${(half * 2).toFixed(1)}`; })),
  ticket: i => line('M3 10H37V16.5A3.5 3.5 0 0 0 37 23.5V30H3V23.5A3.5 3.5 0 0 0 3 16.5zM28 13v3M28 19v3M28 25v3' + times(i + 1, k => `M${9 + k * 3} 15v10`)),
  cup: i => line('M5 17H29V26A9 9 0 0 1 20 35H14A9 9 0 0 1 5 26zM29 20H31A4 4 0 0 1 31 28H29' + times(i + 1, k => `M${11 + k % 3 * 6} ${k < 3 ? '13q-2-2.5 0-5' : '8q2-2.5 0-5'}`)),
  lyra: i => line('M18 15V4H22V15M15 7H25M18 15C9 17 7 25 9 31 11 36 16 37 20 37 24 37 29 36 31 31 33 25 31 17 22 15' + times(Math.min(i + 1, 3), k => `M${17.5 + k * 2.5} 18V32`)) + (i > 2 ? line('M13 24q-1.5 2.5 0 5') : '') + (i > 3 ? line('M27 24q1.5 2.5 0 5') : '') + (i > 4 ? line('M4 21L36 13') : ''),
  bubbles: i => times(i + 1, k => ring(...[[10, 15, 24], [6, 31, 12], [4, 32, 31], [3.500, 13, 7], [2, 22, 5], [2, 24, 37]][k])),
};
const glyph = (id, i) => `<svg class="glyph" viewBox="0 0 40 40" aria-hidden="true">${MOTIFS[lookOf(id).motif](i)}</svg>`;

const place = (inner, x, y, size, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${size / 40}) translate(-20 -20)">${inner}</g>`;
const SCENES = {
  circles: () => `<use href="#c0" x="400" width="190" height="190"/><use href="#c3" x="200" width="190" height="190"/><use href="#c5" x="400" y="200" width="190" height="190"/>`,
  // The beam and the grid floor of Evolve.
  prism: () => ['#ff3b30', '#ff9a2e', '#ffe14d', '#4fd66a', '#4aa8ff', '#8f5cff'].map((color, k) => `<path d="M${436 + k * 5} -10L${300 + k * 48} 620H${348 + k * 48}L${441 + k * 5} -10z" fill="${color}" stroke="none" opacity=".62"/>`).join('')
    + line(times(5, k => `M0 ${440 + k * k * 9}H600`)),
  // The clouds of Lover, with hearts.
  heart: () => [[430, 90, 1.5], [190, 60, 0.9], [330, 270, 1]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})">${line('M-70 30A26 26 0 0 1 -58 -18 38 38 0 0 1 10 -36 32 32 0 0 1 62 -12 22 22 0 0 1 66 30z')}</g>`).join('')
    + [[540, 230, 62, 14], [300, 150, 40, -14], [470, 330, 46, -8], [90, 130, 26, 12], [560, 30, 30, 10], [420, 200, 22, 16]].map(([x, y, s, t]) => place(line(SHAPES.heart), x, y, s, t)).join(''),
  // The gold repairs of Broken Machine.
  cracks: () => line('M470 -10L452 48 470 86 430 150 446 196 402 262 420 318 384 392 398 450 372 610'
    + 'M452 48L400 70 372 60 318 96 286 90M470 86L520 104 548 92 610 130M430 150L382 164 350 206 300 204 262 246M446 196L500 222 520 266 580 280 612 320M402 262L350 290 338 336 280 366M420 318L470 350 482 398 540 430M384 392L330 420 300 470M318 96L300 140 262 156M520 266L506 320M350 206L356 250M548 92L560 40 590 10'),
  // The flower pattern of A Head Full of Dreams, in its colors.
  flower: () => {
    const [r, x, y] = [62, 400, 190], spots = [];
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (Math.abs(a + b) <= 2) spots.push([(a + b / 2) * r, b * r * 0.866]);
    return spots.map(([dx, dy]) => `<circle cx="${x + dx}" cy="${y + dy}" r="${r}" stroke="hsl(${Math.round(Math.atan2(dy, dx) * 180 / Math.PI + 200)} 85% 66%)"/>`).join('');
  },
  // The layered 7 of Map of the Soul, over a sea of light sticks.
  seven: () => [[0, 0], [9, 7], [-8, 11], [4, 20]].map(([dx, dy], k) => place(line(SHAPES.seven), 420 + dx, 170 + dy, 290, k * 1.500 - 2)).join('')
    + times(46, k => dot(1.500 + (k * 7 % 5) * 0.700, (k * 137.500) % 600, 380 + (k * 61.800) % 200)),
  pick: () => line(times(6, k => k === 2 ? '' : `M-20 ${60 + k * 46}L640 ${10 + k * 46}`) + times(5, k => `M-20 152Q310 ${73 + k * 27} 640 102`)),
  rings: () => times(11, k => ring(30 + k * 36, 430, 170)),
  // Setting sun over a grid.
  horizon: () => ring(120, 420, 190) + line(times(7, k => { const y = 200 + k * 16, half = Math.sqrt(120 ** 2 - (y - 190) ** 2); return `M${420 - half} ${y}h${half * 2}`; }) + 'M0 310H600' + times(6, k => `M0 ${318 + k * k * 8 + k * 8}H600`) + times(13, k => `M${420 + (k - 6) * 26} 310L${420 + (k - 6) * 130} 600`)),
  arcs: () => line(times(7, k => `M${600 - 60 - k * 34} -10A${60 + k * 34} ${60 + k * 34} 0 0 0 610 ${60 + k * 34}`)),
  waves: () => line(times(11, k => `M0 ${70 + k * 34}q50 -${34 - k * 2} 100 0t100 0 100 0 100 0 100 0 100 0`)),
  chart: () => line(times(14, k => `M${40 + k * 42} 420V${380 - [40, 90, 60, 130, 100, 170, 140, 220, 180, 260, 210, 300, 250, 340][k]}`)),
};
function scene(id) {
  const { motif } = lookOf(id);
  const inner = SCENES[motif]?.() ?? place(MOTIFS[motif](5), 440, 150, 260, 8) + place(MOTIFS[motif](3), 210, 90, 120, -10) + place(MOTIFS[motif](4), 330, 350, 150, -6);
  return `<svg viewBox="0 0 600 600" class="${motif}">${inner}</svg>`;
}
