// Builds the blocking rules in dist/ from the lists kept in filters/.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { convertHiding, convertList } from './convert-filters.mjs';

mkdirSync('dist/rules', { recursive: true });
const names = ['easylist', 'abpvn'];
const lists = names.map((name) => readFileSync(`filters/${name}.txt`, 'utf8'));
for (const [index, name] of names.entries()) {
  const rules = convertList(lists[index]);
  writeFileSync(`dist/rules/${name}.json`, JSON.stringify(rules));
  console.log(`rules/${name}.json: ${rules.length} rules`);
}
const hiding = convertHiding(lists);
writeFileSync('dist/rules/hiding.json', JSON.stringify(hiding));
console.log(`rules/hiding.json: ${hiding.generic.length} general selectors`);
// The licences of the lists travel with the rules made from them.
copyFileSync('filters/README.md', 'dist/rules/NOTICE.md');
copyFileSync('filters/GPL-3.0.txt', 'dist/rules/GPL-3.0.txt');
