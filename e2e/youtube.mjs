// The YouTube script, on a stand-in page served in place of youtube.com.
import assert from 'node:assert/strict';
import { start, until } from './harness.mjs';

const test = await start({}, ['*://*/*']);
const watch = `<!doctype html><title>Watch</title><script>
  var ytInitialPlayerResponse = { adPlacements: [1], videoDetails: 'v' };
  window.seen = [
    ytInitialPlayerResponse,
    JSON.parse('{"playerAds":[1],"videoDetails":"v"}'),
  ];
  new Response('{"adSlots":[1],"videoDetails":"v"}').json().then((data) => {
    window.seen.push(data);
    document.title = 'Read';
  });
</script>`;
try {
  const page = await test.newPage();
  await page.setRequestInterception(true);
  page.on('request', (request) => {
    void request.respond({
      contentType: 'text/html',
      body: request.url().endsWith('/watch') ? watch : '',
    });
  });
  const keys = async () => {
    await page.goto('https://www.youtube.com/watch');
    await until(page, () => document.title === 'Read');
    return page.evaluate(() => window.seen.flatMap((data) => Object.keys(data)));
  };
  /** Waits until the script is registered for www.youtube.com, or no longer is. */
  const registered = (expected) =>
    test.worker.evaluate(async (wanted) => {
      const found = async () => {
        const [script] = await chrome.scripting.getRegisteredContentScripts({
          ids: ['layzen-youtube'],
        });
        return script?.matches.includes('*://www.youtube.com/*') ?? false;
      };
      while ((await found()) !== wanted) await new Promise((done) => setTimeout(done, 100));
    }, expected);
  const save = (adblock) =>
    test.worker.evaluate((value) => chrome.storage.local.set({ adblock: value }), adblock);

  await save({ enabled: true });
  await registered(true);
  assert.deepEqual(await keys(), ['videoDetails', 'videoDetails', 'videoDetails']);

  // A site left alone gets its adverts back.
  await save({ enabled: true, excluded: ['youtube.com'] });
  await registered(false);
  assert.equal((await keys()).length, 6);
  console.log('YouTube test passed: advert data removed, and kept when the site is left alone.');
} finally {
  await test.close();
}
