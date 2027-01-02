// Finds the entry of a word as it appears in a sentence.
import { IRREGULAR, SUPPLEMENT } from './supplement';

export type DictionaryEntry = [ipa: string, parts: [part: string, meanings: string[]][], base?: string];
export type Dictionary = Record<string, DictionaryEntry>;

export interface Found {
  /** The word the entry belongs to, which differs from the one asked for when inflected. */
  word: string;
  ipa: string;
  parts: [part: string, meanings: string[]][];
  /** What an inflected word is a form of, such as `go` for `went`. */
  base?: Found;
}

const ENDINGS: [RegExp, string[]][] = [
  [/'s$/, ['']],
  [/s'$/, ['s']],
  [/n't$/, ['']],
  [/'(re|ve|ll|d|m)$/, ['']],
  [/ies$/, ['y']],
  [/ied$/, ['y']],
  [/es$/, ['', 'e']],
  [/s$/, ['']],
  // A doubled consonant, as in `stopped`, comes before the plain ending.
  [/([^aeiou])\1(ed|ing|er|est)$/, ['$1']],
  [/ed$/, ['', 'e']],
  [/ing$/, ['', 'e']],
  [/est$/, ['', 'e']],
  [/er$/, ['', 'e']],
];

/** Lower case, without the punctuation around it. */
export function normalizeWord(text: string): string {
  return text
    .toLowerCase()
    .replaceAll('’', "'")
    .replace(/^[^a-z]+|[^a-z']+$/g, '')
    .replace(/^'+|(?<!s)'+$/g, '');
}

export function lookup(dictionary: Dictionary, text: string): Found | null {
  const word = normalizeWord(text);
  const entry = (name: string): DictionaryEntry | undefined =>
    Object.hasOwn(dictionary, name) ? dictionary[name] : Object.hasOwn(SUPPLEMENT, name) ? SUPPLEMENT[name] : undefined;
  const found = (name: string, [ipa, parts]: DictionaryEntry): Found => ({ word: name, ipa, parts });

  const own = entry(word);
  const candidates = [own?.[2], Object.hasOwn(IRREGULAR, word) ? IRREGULAR[word] : undefined];
  // Spelling rules are a guess, so they serve only a word that has no entry.
  if (!own) {
    for (const [ending, replacements] of ENDINGS) {
      if (ending.test(word)) candidates.push(...replacements.map((to) => word.replace(ending, to)));
    }
  }
  const name = candidates.find((candidate) => candidate && candidate !== word && entry(candidate));
  const base = name ? found(name, entry(name) as DictionaryEntry) : undefined;
  if (own) return base ? { ...found(word, own), base } : found(word, own);
  return base ?? null;
}
