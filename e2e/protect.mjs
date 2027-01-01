// Protection against click traps in a real browser.
import assert from 'node:assert/strict';
import { start, until } from './harness.mjs';

const test = await start({
  '/': `<!doctype html><title>Protect</title>
    <video style="width:600px;height:338px;background:#333"></video>
    <button id="real" onclick="this.textContent='pressed'">Real button</button>
    <div id="dialog" style="position:fixed;right:0;bottom:0;width:200px;height:90px;background:#fff">Cookie notice</div>
    <a id="trap" href="https://ads.example/" style="position:fixed;inset:0;z-index:9999"></a>`,
});
try {
  const page = await test.newPage(`${test.url}/`);
  const top = () =>
    page.evaluate(() => {
      const box = document.getElementById('real').getBoundingClientRect();
      return document.elementFromPoint(box.x + 5, box.y + 5).id;
    });
  await test.send(page, 'content/ping');
  assert.equal(await top(), 'trap');

  const protect = (enabled) =>
    test.extension.evaluate(
      (value) => chrome.storage.local.set({ 'protect:127.0.0.1': { enabled: value } }),
      enabled,
    );
  await protect(true);
  await until(page, () => document.querySelector('[data-layzen-blocked]'));
  assert.equal(await top(), 'real');
  await page.bringToFront();
  await page.click('#real');
  assert.equal(await page.$eval('#real', (node) => node.textContent), 'pressed');
  assert.equal(await page.$eval('#dialog', (node) => getComputedStyle(node).display), 'block');

  await protect(false);
  await until(page, () => !document.querySelector('[data-layzen-blocked]'));
  assert.equal(await top(), 'trap');
  console.log('Protect test passed: click trap blocked and restored.');
} finally {
  await test.close();
}
