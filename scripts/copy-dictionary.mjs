// Puts the dictionary and its licences into dist/.
import { copyFileSync, mkdirSync } from 'node:fs';

mkdirSync('dist/dictionary', { recursive: true });
copyFileSync('dictionary/en-vi.json.gz', 'dist/dictionary/en-vi.json.gz');
copyFileSync('dictionary/README.md', 'dist/dictionary/NOTICE.md');
