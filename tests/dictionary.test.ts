import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';

import { convert, readCmudict, toIpa } from '../scripts/convert-dictionary.mjs';
import { lookup, normalizeWord, type Dictionary } from '../src/dictionary/lookup';

describe('converting the sources', () => {
  it('writes ARPAbet as IPA, with the stress before the syllable', () => {
    expect(toIpa('HH AH0 L OW1')).toBe('həˈloʊ');
    expect(toIpa('K AE1 T S')).toBe('kæts');
    expect(toIpa('IH0 K S T R IY1 M')).toBe('ɪkˈstrim');
    expect(toIpa('CH IH1 L D R AH0 N')).toBe('ˈtʃɪldrən');
  });

  it('keeps English words with their meanings and pronunciation', () => {
    const entry = (word: string, lang_code: string, senses: object[]) => ({
      word,
      lang_code,
      pos_title: 'Danh từ',
      senses,
    });
    const dictionary = convert(
      [
        entry('Cats', 'en', [{ glosses: ['Số nhiều của cat.'], form_of: [{ word: 'cat' }] }]),
        entry('two words', 'en', [{ glosses: ['x'] }]),
        entry('mèo', 'vi', [{ glosses: ['x'] }]),
        entry('empty', 'en', [{ glosses: [''] }]),
      ],
      readCmudict('cats K AE1 T S\ncats(2) K AH0 T S # note\n'),
    );
    expect(dictionary).toEqual({ cats: ['kæts', [['Danh từ', ['Số nhiều của cat']]], 'cat'] });
  });
});

describe('lookup', () => {
  const dictionary = JSON.parse(
    gunzipSync(readFileSync('dictionary/en-vi.json.gz')).toString(),
  ) as Dictionary;

  it('ignores the punctuation around a word', () => {
    expect(normalizeWord('“Hello,”')).toBe('hello');
    expect(normalizeWord("'the' ")).toBe('the');
    expect(normalizeWord("cats'")).toBe("cats'");
    expect(normalizeWord("don’t!")).toBe("don't");
  });

  it('leads an inflected word to its base', () => {
    expect(lookup(dictionary, 'children')?.base?.word).toBe('child');
    expect(lookup(dictionary, 'went')?.base?.word).toBe('go');
    expect(lookup(dictionary, 'playing')?.word).toBeDefined();
    expect(lookup(dictionary, 'insects')?.word).toMatch(/^insects?$/);
  });

  it('knows the common words the source lacks, and admits what it does not know', () => {
    expect(lookup(dictionary, 'His')?.parts[0]?.[1][0]).toContain('Của anh ấy');
    expect(lookup(dictionary, 'zzqx')).toBeNull();
    expect(lookup(dictionary, 'constructor')?.word).not.toBe('Object');
  });
});
