// Cinema Mode in a real browser, with a player trapped in a clipped, transformed box.
import assert from 'node:assert/strict';
import { start, until } from './harness.mjs';

const test = await start({
  '/live': `<!doctype html><title>Live</title><div style="display:flex">
    <video id="main" style="width:600px;height:338px;background:#444"></video>
    <ytd-live-chat-frame style="display:block;width:340px;height:500px;background:#fff">
      <button onclick="this.textContent = 'sent'">Send message</button>
    </ytd-live-chat-frame></div>`,
  '/': `<!doctype html><title>Cinema</title><style>
      #trap { position: relative; z-index: 1; width: 420px; height: 240px; overflow: hidden;
        transform: rotate(0deg); margin: 30px; }
      video { width: 400px; height: 225px; background: #444; }
      #cover { position: fixed; top: 0; right: 0; width: 200px; height: 100%; z-index: 999999; }
    </style><div id="trap"><div id="player"><video id="main"></video></div></div>
    <div id="cover"></div>`,
});
try {
  const page = await test.newPage(`${test.url}/`);
  const snapshot = () =>
    page.evaluate(() => {
      const video = document.getElementById('main');
      const { width, height } = video.getBoundingClientRect();
      const centre = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
      return {
        markup: document.body.innerHTML,
        width: Math.round(width),
        height: Math.round(height),
        centred: centre === video,
      };
    });
  const before = await snapshot();

  assert.equal((await test.send(page, 'cinema/set', { active: true })).cinema, true);
  const during = await snapshot();
  assert.ok(during.width > 900, `Player is only ${during.width}px wide`);
  assert.ok(Math.abs(during.height - (during.width * 9) / 16) < 20, `Height is ${during.height}`);
  assert.ok(during.centred, 'The player is not in the middle of the window');

  await page.bringToFront();
  assert.equal(
    await page.$eval('#main', (element) => getComputedStyle(element.closest('[data-layzen-cinema]'), '::backdrop').backgroundColor),
    'rgb(0, 0, 0)',
  );
  await (await page.waitForSelector('aria/Exit Cinema Mode')).click();
  await until(page, () => !document.querySelector('[data-layzen-cinema]'));
  assert.deepEqual(await snapshot(), before);

  const commands = await test.worker.evaluate(() => chrome.commands.getAll());
  // A script-installed extension gets no key assigned, so only registration is checked.
  assert.ok(commands.some((command) => command.name === 'toggle-cinema'));
  await test.send(page, 'cinema/toggle');
  assert.ok((await snapshot()).centred);
  await page.bringToFront();
  await page.keyboard.press('Escape');
  await until(page, () => !document.querySelector('[data-layzen-cinema]'));
  assert.deepEqual(await snapshot(), before);

  await test.send(page, 'cinema/set', { active: true });
  await test.send(page, 'cinema/set', { active: false });
  assert.deepEqual(await snapshot(), before);
  // A live chat stays beside the player and can still be used.
  await page.goto(`${test.url}/live`);
  const boxes = () =>
    page.evaluate(() =>
      ['#main', 'ytd-live-chat-frame'].map((selector) => {
        const { left, right, width } = document.querySelector(selector).getBoundingClientRect();
        return { left: Math.round(left), right: Math.round(right), width: Math.round(width) };
      }),
    );
  const original = await boxes();
  await test.send(page, 'cinema/set', { active: true });
  const [video, chat] = await boxes();
  assert.ok(video.width > 500 && video.right <= chat.left, JSON.stringify({ video, chat }));
  assert.equal(chat.right, 1000 - 16);
  const chatBottom = await page.$eval('ytd-live-chat-frame', (node) => node.getBoundingClientRect().bottom);
  const exit = await (await page.waitForSelector('aria/Exit Cinema Mode')).boundingBox();
  assert.ok(chatBottom <= exit.y, 'The controls bar covers the chat');
  const bar = await (await page.waitForSelector('aria/Exit Cinema Mode')).boundingBox();
  const bottom = await page.$eval('#main', (element) => element.getBoundingClientRect().bottom);
  assert.ok(bar.y - bottom > 12, `Controls are ${bar.y - bottom}px below the player`);
  await page.bringToFront();
  await page.click('ytd-live-chat-frame button');
  assert.equal(await page.$eval('ytd-live-chat-frame button', (node) => node.textContent), 'sent');
  await page.keyboard.press('Escape');
  await until(page, () => !document.querySelector('[data-layzen-cinema-side]'));
  assert.deepEqual(await boxes(), original);

  console.log('Cinema test passed: player enlarged and the page restored exactly.');
} finally {
  await test.close();
}
