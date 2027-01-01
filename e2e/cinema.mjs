// Cinema Mode in a real browser, with a player trapped in a clipped, transformed box.
import assert from 'node:assert/strict';
import { start, until } from './harness.mjs';

const test = await start({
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
  const slider = await page.waitForSelector('aria/Darkness');
  await slider.focus();
  await page.keyboard.press('Home');
  assert.equal(
    await page.$eval('#trap', (element) => getComputedStyle(element, '::backdrop').backgroundColor),
    'rgba(0, 0, 0, 0.5)',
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
  console.log('Cinema test passed: player enlarged and the page restored exactly.');
} finally {
  await test.close();
}
