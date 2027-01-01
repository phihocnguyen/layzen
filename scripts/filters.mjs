// Builds the blocking rules in dist/ from the lists kept in filters/.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { convertList } from './convert-filters.mjs';

mkdirSync('dist/rules', { recursive: true });
for (const name of ['easylist', 'abpvn']) {
  const rules = convertList(readFileSync(`filters/${name}.txt`, 'utf8'));
  writeFileSync(`dist/rules/${name}.json`, JSON.stringify(rules));
  console.log(`rules/${name}.json: ${rules.length} rules`);
}
// The licences of the lists travel with the rules made from them.
copyFileSync('filters/README.md', 'dist/rules/NOTICE.md');
copyFileSync('filters/GPL-3.0.txt', 'dist/rules/GPL-3.0.txt');
