export type { DictionaryEntry } from '../src/dictionary/lookup';
import type { DictionaryEntry } from '../src/dictionary/lookup';

export function toIpa(phones: string): string;
export function readCmudict(text: string): Map<string, string>;
export function convert(
  entries: object[],
  pronunciations: Map<string, string>,
): Record<string, DictionaryEntry>;
