import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { listSets, saveWord } from '../src/background/vocabulary';
import { toWord } from '../src/caption/vocabulary';
import { createSet, deleteSet, deleteWord, getSets, moveWord, renameSet, updateWord } from '../src/storage/vocabulary';
import { stubStorage } from './fakeStorage';

beforeEach(() => {
  stubStorage();
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const word = toWord(
  {
    word: 'children',
    ipa: 'x',
    parts: [['Danh từ', ['Số nhiều của child']]],
    base: { word: 'child', ipa: 'tʃaɪld', parts: [['Danh từ', ['Đứa bé', 'Đứa con']]] },
  },
  'The children went home.',
);

describe('vocabulary', () => {
  it('keeps the base of an inflected word, once per set', async () => {
    expect(word).toMatchObject({ word: 'child', meaning: 'Đứa bé', part: 'Danh từ' });
    await expect(saveWord({ id: '', name: 'Films', word })).resolves.toEqual({ added: true, name: 'Films' });
    await expect(saveWord({ id: '', name: 'films', word })).resolves.toEqual({ added: false, name: 'Films' });
    await expect(listSets({ word: 'Child' })).resolves.toMatchObject([{ name: 'Films', has: true }]);
  });

  it('does not lose words added at the same time', async () => {
    const id = await createSet('A');
    await Promise.all(['one', 'two', 'three'].map((text) => saveWord({ id, name: '', word: { word: text } })));
    expect((await getSets())[0]?.words).toHaveLength(3);
  });

  it('renames, edits, moves and deletes', async () => {
    const a = await createSet('A');
    const b = await createSet('B');
    await saveWord({ id: a, name: '', word });
    await renameSet(a, 'First');
    await updateWord(a, 'child', { note: 'n' });
    await moveWord(a, b, 'child');
    expect(await getSets()).toMatchObject([
      { name: 'First', words: [] },
      { name: 'B', words: [{ word: 'child', note: 'n' }] },
    ]);
    await deleteWord(b, 'child');
    await deleteSet(a);
    expect(await getSets()).toMatchObject([{ name: 'B', words: [] }]);
  });
});
