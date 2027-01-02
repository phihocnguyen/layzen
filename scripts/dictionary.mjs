// Rebuilds dictionary/en-vi.json.gz, which is committed so that a build does not
// depend on files that change upstream. Download both sources, then run:
//   node scripts/dictionary.mjs raw-wiktextract-data.jsonl.gz cmudict.dict
//   https://kaikki.org/viwiktionary/rawdata.html
//   https://github.com/cmusphinx/cmudict
import { createReadStream, readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { createGunzip, gzipSync } from 'node:zlib';
import { convert, readCmudict } from './convert-dictionary.mjs';

const [wiktionary, cmudict] = process.argv.slice(2);
if (!wiktionary || !cmudict) throw new Error('Give the Wiktionary file and cmudict.dict.');

const entries = [];
const lines = createInterface({ input: createReadStream(wiktionary).pipe(createGunzip()) });
for await (const line of lines) {
  const entry = JSON.parse(line);
  if (entry.lang_code === 'en') entries.push(entry);
}
const dictionary = convert(entries, readCmudict(readFileSync(cmudict, 'utf8')));
const packed = gzipSync(JSON.stringify(dictionary), { level: 9 });
writeFileSync('dictionary/en-vi.json.gz', packed);
console.log(`${Object.keys(dictionary).length} words, ${(packed.length / 1e6).toFixed(1)} MB`);
