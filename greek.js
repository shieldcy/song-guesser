'use strict';
// Writes a Greek title the way it sounds, so Greek letters and any style of greeklish come out the same:
// "Μαχαιρίτσας", "Maxairitsas" and "Machairitsas" all become "maheritsas". Used by the search and by update-songs.mjs.
const GREEK_SOUNDS = [
  [/ς/g, 'σ'], [/ου|ou/g, 'U'], [/αυ|au/g, 'av'], [/ευ|eu/g, 'ev'], [/μπ|mp/g, 'b'], [/ντ|nt/g, 'd'], [/γκ|γγ|gk|gg|ng/g, 'g'],
  [/θ|th|8/g, 'T'], [/αι|ai/g, 'e'], [/ει|οι|υι|ei|oi/g, 'i'], [/ch|kh|ks|χ|ξ|x|3/g, 'h'], [/ph|φ|β|b|f/g, 'v'], [/ψ/g, 'ps'],
  [/ω|ο|w/g, 'o'], [/η|ι|υ|y|u/g, 'i'], [/α/g, 'a'], [/ε/g, 'e'], [/γ/g, 'g'], [/δ/g, 'd'], [/ζ|j/g, 'z'], [/κ|c|q/g, 'k'], [/λ/g, 'l'],
  [/μ/g, 'm'], [/ν/g, 'n'], [/π/g, 'p'], [/ρ/g, 'r'], [/σ/g, 's'], [/τ/g, 't'],
];
function greekSound(text) {
  let s = text.toLowerCase().normalize('NFD').replace(/\p{M}|['’‘΄`]/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  for (const [from, to] of GREEK_SOUNDS) s = s.replace(from, to);
  return s.replace(/(.)\1+/g, '$1');
}
