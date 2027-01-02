// The user's vocabulary sets, kept in the browser.

export const VOCABULARY_KEY = 'vocabulary';

export interface Word {
  word: string;
  ipa: string;
  part: string;
  meaning: string;
  /** The sentence it was heard in. */
  example: string;
  note: string;
  added: number;
}

export interface VocabularySet {
  id: string;
  name: string;
  words: Word[];
}

export const MAX_NAME = 60;
const MAX_TEXT = 500;

const text = (value: unknown, limit = MAX_TEXT) =>
  typeof value === 'string' ? value.trim().slice(0, limit) : '';
const record = (value: unknown) =>
  (typeof value === 'object' && value !== null ? value : {}) as Record<string, unknown>;
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

/** A word from outside, or null if it has none. */
export function readWord(value: unknown): Word | null {
  const stored = record(value);
  const word = text(stored.word, 60);
  if (!word) return null;
  return {
    word,
    ipa: text(stored.ipa, 80),
    part: text(stored.part, 80),
    meaning: text(stored.meaning),
    example: text(stored.example),
    note: text(stored.note),
    added: typeof stored.added === 'number' ? stored.added : Date.now(),
  };
}

export async function getSets(): Promise<VocabularySet[]> {
  const value: unknown = (await chrome.storage.local.get(VOCABULARY_KEY))[VOCABULARY_KEY];
  return list(value).flatMap((item) => {
    const stored = record(item);
    const id = text(stored.id);
    const name = text(stored.name, MAX_NAME);
    const words = list(stored.words).flatMap((entry) => readWord(entry) ?? []);
    return id && name ? [{ id, name, words }] : [];
  });
}

// One change at a time, so that two of them do not overwrite each other.
let queue: Promise<unknown> = Promise.resolve();
function change<T>(apply: (sets: VocabularySet[]) => T): Promise<T> {
  const done = queue.then(async () => {
    const sets = await getSets();
    const result = apply(sets);
    await chrome.storage.local.set({ [VOCABULARY_KEY]: sets });
    return result;
  });
  queue = done.catch(() => undefined);
  return done;
}

const same = (a: string, b: string) => a.toLocaleLowerCase() === b.toLocaleLowerCase();

function find(sets: VocabularySet[], id: string): VocabularySet {
  const set = sets.find((candidate) => candidate.id === id);
  if (!set) throw new Error('That vocabulary set no longer exists.');
  return set;
}

/** Returns the new set's id, or the id of the set that already has the name. */
function create(sets: VocabularySet[], name: string): string {
  const wanted = text(name, MAX_NAME);
  if (!wanted) throw new Error('A set needs a name.');
  const found = sets.find((set) => same(set.name, wanted));
  if (found) return found.id;
  const id = crypto.randomUUID();
  sets.push({ id, name: wanted, words: [] });
  return id;
}

export const createSet = (name: string) => change((sets) => create(sets, name));

export const renameSet = (id: string, name: string) =>
  change((sets) => {
    const wanted = text(name, MAX_NAME);
    if (wanted) find(sets, id).name = wanted;
  });

export const deleteSet = (id: string) =>
  change((sets) => {
    sets.splice(sets.indexOf(find(sets, id)), 1);
  });

/** Adds to the set `id`, or to one called `name`. Says whether the word was new to it. */
export const addWord = (target: { id: string } | { name: string }, word: Word) =>
  change((sets) => {
    const set = find(sets, 'id' in target ? target.id : create(sets, target.name));
    const added = !set.words.some((entry) => same(entry.word, word.word));
    if (added) set.words.push(word);
    return { added, name: set.name };
  });

export const updateWord = (id: string, word: string, changes: Partial<Word>) =>
  change((sets) => {
    const entry = find(sets, id).words.find((candidate) => same(candidate.word, word));
    if (entry) Object.assign(entry, changes);
  });

export const deleteWord = (id: string, word: string) =>
  change((sets) => {
    const set = find(sets, id);
    set.words = set.words.filter((entry) => !same(entry.word, word));
  });

/** Moves a word; one the other set already has is only taken out of this one. */
export const moveWord = (from: string, to: string, word: string) =>
  change((sets) => {
    if (from === to) return;
    const source = find(sets, from);
    const target = find(sets, to);
    const entry = source.words.find((candidate) => same(candidate.word, word));
    if (!entry) return;
    source.words.splice(source.words.indexOf(entry), 1);
    if (!target.words.some((candidate) => same(candidate.word, word))) target.words.push(entry);
  });
