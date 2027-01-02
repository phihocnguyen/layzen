// A long stretch of speech is translated a clause at a time. A clause already
// translated is not translated again, so the work does not grow with the speech.

/** A clause longer than this many words is also cut at a comma. */
const LONG = 10;

export function clauses(text: string): string[] {
  return text
    .split(/(?<=[.?!])\s+/)
    .flatMap((sentence) =>
      sentence.split(' ').length > LONG ? sentence.split(/(?<=[,;:])\s+/) : [sentence],
    )
    .filter(Boolean);
}

/** `translate`, remembering the latest clauses it has done. */
export function remembering(
  translate: (clause: string) => Promise<string>,
  size = 50,
): (clause: string) => Promise<string> {
  const known = new Map<string, string>();
  return async (clause) => {
    const found = known.get(clause);
    if (found !== undefined) return found;
    const result = await translate(clause);
    known.set(clause, result);
    // A Map keeps the order of insertion, so the first key is the oldest.
    if (known.size > size) known.delete(known.keys().next().value as string);
    return result;
  };
}
