// Video detection in a real page.
import assert from 'node:assert/strict';
import { start } from './harness.mjs';

const test = await start({
  '/': `<!doctype html><title>Videos</title>
    <video id="tiny" width="120" height="70"></video>
    <video id="main" controls width="640" height="360"></video>
    <video id="side" width="300" height="170"></video>`,
  '/none': '<!doctype html><title>None</title><p>No video</p>',
});
try {
  const page = await test.newPage(`${test.url}/`);
  assert.deepEqual(await test.send(page, 'video/detect'), {
    found: true,
    label: 'video#main',
  });

  await page.goto(`${test.url}/none`);
  assert.equal((await test.send(page, 'video/detect')).found, false);
  console.log('Video test passed: main player detected.');
} finally {
  await test.close();
}
