// Video detection in a real page.
import assert from 'node:assert/strict';
import { start } from './harness.mjs';

const test = await start({
  '/': `<!doctype html><title>Videos</title>
    <video id="tiny" width="120" height="70"></video>
    <video id="main" controls width="640" height="360"></video>
    <video id="side" width="300" height="170"></video>`,
  '/embed': `<!doctype html><title>Embed</title>
    <iframe id="yt" width="640" height="360" src="https://www.youtube.com/embed/none" sandbox></iframe>`,
  '/late': `<!doctype html><title>Late</title><div id="host"></div><script>
    setTimeout(() => {
      const root = document.getElementById('host').attachShadow({ mode: 'open' });
      root.innerHTML = '<video id="late" width="640" height="360"></video>';
      document.getElementById('host').append(document.createElement('i'));
    }, 600);
  </script>`,
  '/none': '<!doctype html><title>None</title><p>No video</p>',
});
try {
  const page = await test.newPage(`${test.url}/`);
  assert.deepEqual(await test.send(page, 'video/detect'), {
    found: true,
    label: 'video#main',
  });

  await page.goto(`${test.url}/embed`);
  assert.equal((await test.send(page, 'video/detect')).label, 'iframe#yt (www.youtube.com)');

  await page.goto(`${test.url}/late`);
  assert.equal((await test.send(page, 'video/detect')).label, 'video#late');

  await page.goto(`${test.url}/none`);
  assert.equal((await test.send(page, 'video/detect')).found, false);
  console.log('Video test passed: main player detected.');
} finally {
  await test.close();
}
