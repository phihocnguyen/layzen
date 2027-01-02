// The scripts that run on web pages have to stay small.
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';

const LIMITS = { 'content.js': 60, 'guard.js': 5, 'hide.js': 5, 'youtube.js': 5, 'captions.js': 35 };

for (const [file, limit] of Object.entries(LIMITS)) {
  const size = statSync(`dist/${file}`).size / 1024;
  assert.ok(size < limit, `${file} is ${size.toFixed(1)} KB, over the ${limit} KB limit.`);
}
console.log('Size test passed: page scripts are within their limits.');
