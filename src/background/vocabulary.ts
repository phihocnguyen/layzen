// The captions on a page cannot be trusted with storage of their own shape, so
// they ask here.
import { addWord, getSets, readWord } from '../storage/vocabulary';

export interface SetChoice {
  id: string;
  name: string;
  /** Whether it already has the word. */
  has: boolean;
}

export async function listSets({ word }: { word: string }): Promise<SetChoice[]> {
  const wanted = word.toLocaleLowerCase();
  return (await getSets()).map(({ id, name, words }) => ({
    id,
    name,
    has: words.some((entry) => entry.word.toLocaleLowerCase() === wanted),
  }));
}

export function saveWord({ id, name, word }: { id: string; name: string; word: unknown }) {
  const read = readWord(word);
  if (!read) throw new Error('There is no word to add.');
  return addWord(id ? { id } : { name }, read);
}
