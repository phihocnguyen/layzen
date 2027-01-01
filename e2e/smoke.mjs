// Loads the built extension into a throwaway Chrome profile, then clicks its toolbar icon.
// Requires `npm run build` and, once, `npm run test:e2e:setup`. That downloads Chrome for Testing,
// which ignores policies set for the installed Chrome. CHROME_PATH selects another binary.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { getInstalledBrowsers } from '@puppeteer/browsers';
import puppeteer from 'puppeteer-core';

const [downloaded] = await getInstalledBrowsers({ cacheDir: resolve('.chrome') });
const executablePath = process.env.CHROME_PATH ?? downloaded?.executablePath;
assert.ok(executablePath, 'No test browser found. Run: npm run test:e2e:setup');

const server = createServer((_request, response) => {
  response.setHeader('content-type', 'text/html');
  response.end('<!doctype html><title>Test page</title><p>Hello</p>');
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));

const browser = await puppeteer.launch({
  executablePath,
  headless: true,
  pipe: true,
  enableExtensions: true,
});

try {
  const extension = await browser.installExtension(resolve('dist'));
  const { id } = extension;
  const worker = await browser.waitForTarget(
    (target) => target.type() === 'service_worker' && target.url().includes(id),
  );
  assert.equal(worker.url(), `chrome-extension://${id}/background.js`);
  const schemaVersion = await (await worker.worker()).evaluate(async () => {
    // The install handler may still be running, so wait for its write.
    for (let attempt = 0; attempt < 50; attempt += 1) {
      const stored = await chrome.storage.local.get('schemaVersion');
      if (stored.schemaVersion) return stored.schemaVersion;
      await new Promise((done) => setTimeout(done, 100));
    }
    return null;
  });
  assert.equal(schemaVersion, 1, 'Storage was not prepared on install');

  /** Clicks the toolbar icon on a tab and returns the popup's final state. */
  async function openPopup(tab) {
    await tab.bringToFront();
    await extension.triggerAction(tab);
    const target = await browser.waitForTarget((candidate) => candidate.url().endsWith('/popup.html'));
    const popup = await target.asPage();
    await popup.waitForFunction(() => {
      const status = document.querySelector('[role=status]')?.textContent;
      return status && !status.startsWith('Connecting');
    });
    const state = await popup.evaluate(() => ({
      status: document.querySelector('[role=status]').textContent,
      width: getComputedStyle(document.querySelector('main')).width,
    }));
    await popup.close();
    return state;
  }

  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  const connected = { status: 'Connected to 127.0.0.1.', width: '320px' };
  assert.deepEqual(await openPopup(page), connected);
  // Injecting a second time must still leave a working content script.
  assert.deepEqual(await openPopup(page), connected);

  await page.goto('chrome://version');
  assert.equal((await openPopup(page)).status, "Layzen can't run on this page.");

  await page.bringToFront();
  await extension.triggerAction(page);
  const popup = await (
    await browser.waitForTarget((target) => target.url().endsWith('/popup.html'))
  ).asPage();
  await (await popup.waitForSelector('button')).click();
  const dashboard = await (
    await browser.waitForTarget((target) => target.url().includes('/options.html'))
  ).page();
  const errors = [];
  dashboard.on('pageerror', (error) => errors.push(error.message));
  dashboard.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  const heading = () => dashboard.$eval('h2', (node) => node.textContent);
  await dashboard.waitForSelector('h2');
  assert.equal(await heading(), 'Sites');
  await dashboard.click('a[href="#about"]');
  await dashboard.waitForFunction(() => document.querySelector('h2')?.textContent === 'About');
  await dashboard.reload();
  await dashboard.waitForSelector('h2');
  assert.equal(await heading(), 'About');
  assert.deepEqual(errors, []);

  console.log('Smoke test passed: popup connects, refuses browser pages and opens the dashboard.');
} finally {
  await browser.close();
  server.close();
}
