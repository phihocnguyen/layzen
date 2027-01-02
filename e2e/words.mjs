// Looking a word up in the captions: hover pauses the video, a double click opens
// the card. The captions are sent directly, so no speech model is needed.
//   node e2e/words.mjs [screenshot.png]
import assert from 'node:assert/strict';
import { start } from './harness.mjs';

const [screenshot] = process.argv.slice(2);
const test = await start({
  '/': `<!doctype html><title>Words</title><body style="margin:0;background:#222">
    <canvas width="800" height="450"></canvas>
    <div class="html5-video-player" style="width:800px;height:450px"><video id="v" muted style="width:800px;height:450px"></video></div>
    <script>
      const canvas = document.querySelector('canvas');
      const draw = canvas.getContext('2d');
      setInterval(() => draw.fillRect(0, 0, 800, 450), 100);
      const video = document.getElementById('v');
      video.srcObject = canvas.captureStream();
      canvas.remove();
      video.play();
      window.clicks = 0;
      document.addEventListener('dblclick', () => (window.clicks += 1));
    </script>`,
});
try {
  const page = await test.newPage(`${test.url}/`);
  await page.waitForFunction(() => !document.getElementById('v').paused);
  const send = (type, payload) =>
    test.extension.evaluate(
      async (address, message) => {
        const tab = (await chrome.tabs.query({})).find((candidate) => candidate.url === address);
        await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['captions.js'] });
        await chrome.tabs.sendMessage(tab.id, message);
      },
      page.url(),
      { type, payload },
    );
  await send('caption/text', { text: 'The children went home.', final: false });
  await page.bringToFront();

  const wordAt = (text) =>
    page.evaluate((wanted) => {
      const words = document.querySelector('layzen-captions').shadowRoot.querySelectorAll('.word');
      const box = [...words].find((word) => word.textContent === wanted).getBoundingClientRect();
      return [box.x + box.width / 2, box.y + box.height / 2];
    }, text);
  const card = () =>
    page.evaluate(() => document.querySelector('layzen-captions')?.shadowRoot.querySelector('.card')?.textContent ?? null);
  const playing = () => page.evaluate(() => !document.getElementById('v').paused);

  const [x, y] = await wordAt('children');
  await page.mouse.move(x, y);
  await new Promise((done) => setTimeout(done, 200));
  assert.equal(await playing(), false, 'Pointing at a word did not pause the video.');

  await page.mouse.click(x, y, { count: 2 });
  await page.waitForFunction(() =>
    document.querySelector('layzen-captions').shadowRoot.querySelector('.card li'),
  );
  const text = await card();
  assert.match(text, /Từ gốc: child/);
  assert.match(text, /^children\/ˈtʃɪldrən\/🔊✕/);
  assert.equal(await page.evaluate(() => window.clicks), 0, 'The page saw the double click.');
  console.log('Card:', text.slice(0, 160));
  if (screenshot) await page.screenshot({ path: screenshot });

  // The speaker is there wherever the computer has an English voice.
  const voices = await page.evaluate(
    () => !document.querySelector('layzen-captions').shadowRoot.querySelector('[aria-label^="Đọc từ"]').hidden,
  );
  console.log('Speaker shown:', voices);

  // Adding the word to a new set.
  await (await page.waitForSelector('aria/+ Thêm vào bộ từ vựng')).click();
  const name = await page.waitForSelector('aria/Tên bộ từ vựng mới');
  await name.type('Phim k');
  assert.equal(await playing(), false, 'The video carried on while a name was typed.');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() =>
    document.querySelector('layzen-captions').shadowRoot.querySelector('[role="status"]'),
  );
  const saved = await test.worker.evaluate(async () => (await chrome.storage.local.get('vocabulary')).vocabulary);
  assert.equal(saved[0].name, 'Phim k');
  assert.equal(saved[0].words[0].word, 'child');
  if (screenshot) await page.screenshot({ path: screenshot.replace('.png', '-added.png') });
  await page.evaluate(() => {});

  // A long entry on a small window scrolls inside the card.
  await page.mouse.move(5, 5);
  await new Promise((done) => setTimeout(done, 900));
  await page.setViewport({ width: 640, height: 360 });
  await send('caption/text', { text: 'I get it.', final: false });
  await page.bringToFront();
  await new Promise((done) => setTimeout(done, 1200));
  const [gx, gy] = await wordAt('get');
  await page.mouse.move(gx, gy);
  await page.mouse.click(gx, gy, { count: 2 });
  await page.waitForFunction(() =>
    document.querySelector('layzen-captions').shadowRoot.querySelector('.card li'),
  );
  const box = await page.evaluate(() => {
    const found = document.querySelector('layzen-captions').shadowRoot.querySelector('.card');
    const { top, left, right } = found.getBoundingClientRect();
    return { top, left, right, width: window.innerWidth, wide: found.scrollWidth - found.clientWidth };
  });
  assert.ok(box.top >= 0 && box.left >= 0 && box.right <= box.width && box.wide <= 0, JSON.stringify(box));
  if (screenshot) await page.screenshot({ path: screenshot.replace('.png', '-small.png') });

  await page.mouse.move(5, 5);
  await new Promise((done) => setTimeout(done, 900));
  assert.equal(await card(), null, 'The card stayed after the pointer left.');
  assert.equal(await playing(), true, 'The video did not carry on.');
  console.log('Word lookup test passed.');
} finally {
  await test.close();
}
