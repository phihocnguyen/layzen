// Turns Vietnamese Wiktionary's English entries and CMUdict into Layzen's compact
// dictionary: { word: [ipa, [[part of speech, [meanings]]], base word] }.

const MAX_PARTS = 4;
const MAX_MEANINGS = 3;

const VOWELS = {
  AA: 'ɑ', AE: 'æ', AH: 'ʌ', AO: 'ɔ', AW: 'aʊ', AY: 'aɪ', EH: 'ɛ', ER: 'ɝ', EY: 'eɪ',
  IH: 'ɪ', IY: 'i', OW: 'oʊ', OY: 'ɔɪ', UH: 'ʊ', UW: 'u',
};
const CONSONANTS = {
  B: 'b', CH: 'tʃ', D: 'd', DH: 'ð', F: 'f', G: 'ɡ', HH: 'h', JH: 'dʒ', K: 'k', L: 'l',
  M: 'm', N: 'n', NG: 'ŋ', P: 'p', R: 'r', S: 's', SH: 'ʃ', T: 't', TH: 'θ', V: 'v',
  W: 'w', Y: 'j', Z: 'z', ZH: 'ʒ',
};
/** Consonants that can open a syllable together, for placing the stress mark. */
const ONSETS = /^([bdfɡkpt]r|[bfɡkp]l|[dtkɡs]w|s[ptkmnlf]|s[ptk]r|[bfkmpv]j|θr|ʃr|hj)$/;

/** CMUdict's ARPAbet, such as `HH AH0 L OW1`, as IPA. */
export function toIpa(phones) {
  const sounds = phones.split(' ').map((phone) => {
    const stress = /\d$/.test(phone) ? phone.slice(-1) : null;
    const name = stress === null ? phone : phone.slice(0, -1);
    if (stress === null) return { ipa: CONSONANTS[name] ?? '', vowel: false };
    // The unstressed forms of these two have letters of their own.
    const ipa = stress === '0' && name === 'AH' ? 'ə' : stress === '0' && name === 'ER' ? 'ɚ' : VOWELS[name];
    return { ipa: ipa ?? '', vowel: true, mark: stress === '1' ? 'ˈ' : stress === '2' ? 'ˌ' : '' };
  });
  const syllables = sounds.filter((sound) => sound.vowel).length;
  const marks = new Map();
  let previous = -1;
  sounds.forEach((sound, index) => {
    if (!sound.vowel) return;
    if (sound.mark && syllables > 1) {
      // The mark goes before the consonants that open the syllable.
      let start = index;
      if (start - 1 > previous) start -= 1;
      while (start - 1 > previous && ONSETS.test(sounds.slice(start - 1, index).map((s) => s.ipa).join(''))) {
        start -= 1;
      }
      if (previous === -1) start = 0;
      marks.set(start, sound.mark);
    }
    previous = index;
  });
  return sounds.map((sound, index) => (marks.get(index) ?? '') + sound.ipa).join('');
}

/** CMUdict's first pronunciation of each word. */
export function readCmudict(text) {
  const ipa = new Map();
  for (const line of text.split('\n')) {
    const entry = line.split('#')[0].trim();
    const space = entry.indexOf(' ');
    const word = entry.slice(0, space);
    // A further pronunciation is written `word(2)`.
    if (space > 0 && !word.includes('(')) ipa.set(word, toIpa(entry.slice(space + 1).trim()));
  }
  return ipa;
}

const clean = (gloss) => gloss.replace(/\s+/g, ' ').trim().replace(/[.;]$/, '');

/** `entries` are Wiktextract's objects; only single English words are kept. */
export function convert(entries, pronunciations) {
  const words = new Map();
  for (const entry of entries) {
    if (entry.lang_code !== 'en') continue;
    const word = String(entry.word).toLowerCase().replaceAll('’', "'");
    if (!/^[a-z][a-z'-]*$/.test(word)) continue;
    const found = words.get(word) ?? { ipa: '', parts: new Map(), base: '' };
    words.set(word, found);
    found.ipa ||= entry.sounds?.find((sound) => /^\/.+\/$/.test(sound.ipa ?? ''))?.ipa.slice(1, -1) ?? '';
    for (const sense of entry.senses ?? []) {
      const meaning = clean(sense.glosses?.at(-1) ?? '');
      if (!meaning) continue;
      found.base ||= sense.form_of?.[0]?.word?.toLowerCase() ?? '';
      const meanings = found.parts.get(entry.pos_title) ?? [];
      if (meanings.length < MAX_MEANINGS && !meanings.includes(meaning)) meanings.push(meaning);
      found.parts.set(entry.pos_title, meanings);
    }
  }
  const dictionary = {};
  for (const [word, { ipa, parts, base }] of [...words].sort(([a], [b]) => (a < b ? -1 : 1))) {
    if (!parts.size) continue;
    const entry = [pronunciations.get(word) ?? ipa, [...parts].slice(0, MAX_PARTS)];
    if (base && base !== word) entry.push(base);
    dictionary[word] = entry;
  }
  return dictionary;
}
