// Checks layouts apply on page load, without a click. Chrome's permission prompt
// cannot be answered by a script, so this loads a copy of the build that already
// has access to the test server.
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { getInstalledBrowsers } from '@puppeteer/browsers';
import puppeteer from 'puppeteer-core';

import { closeWelcome } from './harness.mjs';

const [downloaded] = await getInstalledBrowsers({ cacheDir: resolve('.chrome') });
const executablePath = process.env.CHROME_PATH ?? downloaded?.executablePath;
assert.ok(executablePath, 'No test browser found. Run: npm run test:e2e:setup');

const directory = mkdtempSync(join(tmpdir(), 'layzen-e2e-'));
cpSync(resolve('dist'), directory, { recursive: true });
const manifestPath = join(directory, 'manifest.json');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
manifest.host_permissions = ['*://127.0.0.1/*'];
writeFileSync(manifestPath, JSON.stringify(manifest));

const server = createServer((_request, response) => {
  response.setHeader('content-type', 'text/html');
  response.end(
    `<!doctype html><title>Auto apply</title><div id="ad">Advert</div>` +
      `<video id="main" style="width:600px;height:338px"></video>`,
  );
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const url = `http://127.0.0.1:${server.address().port}/`;

const browser = await puppeteer.launch({
  executablePath,
  headless: true,
  pipe: true,
  enableExtensions: true,
});

try {
  await browser.installExtension(directory);
  await closeWelcome(browser);
  const worker = await (
    await browser.waitForTarget((target) => target.type() === 'service_worker')
  ).worker();
  const registered = (count) =>
    worker.evaluate(async (expected) => {
      for (let attempt = 0; attempt < 50; attempt += 1) {
        const scripts = await chrome.scripting.getRegisteredContentScripts();
        if (scripts.length === expected) return true;
        await new Promise((done) => setTimeout(done, 100));
      }
      return false;
    }, count);

  await worker.evaluate(() =>
    chrome.storage.local.set({
      'profile:127.0.0.1': {
        hostname: '127.0.0.1',
        enabled: true,
        rules: [{ selector: '#ad', declarations: { display: 'none' } }],
        updatedAt: 1,
      },
    }),
  );
  assert.ok(await registered(1), 'Saving a layout did not register the content script');

  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(url);
  const display = () => page.$eval('#ad', (element) => getComputedStyle(element).display);
  const hidden = () =>
    page.waitForFunction(() => getComputedStyle(document.getElementById('ad')).display === 'none');
  await hidden();

  // A page that removes the stylesheet gets it back.
  await page.evaluate(() => document.querySelector('style[data-layzen-styles]').remove());
  await hidden();

  // Elements added later are covered too.
  await page.evaluate(() => {
    document.getElementById('ad').remove();
    document.body.insertAdjacentHTML('beforeend', '<div id="ad">New advert</div>');
  });
  assert.equal(await display(), 'none');

  await worker.evaluate(() => chrome.storage.local.remove('profile:127.0.0.1'));
  assert.ok(await registered(0), 'Removing the layout did not unregister the content script');
  await page.reload();
  assert.equal(await display(), 'block');

  // Cinema Mode can be set to start by itself.
  await worker.evaluate(() =>
    chrome.storage.local.set({ 'cinema:127.0.0.1': { autoStart: true } }),
  );
  assert.ok(await registered(1), 'Auto start did not register the content script');
  await page.reload();
  await page.waitForFunction(() => document.querySelector('[data-layzen-cinema]'), {
    polling: 100,
  });
  await worker.evaluate(() => chrome.storage.local.remove('cinema:127.0.0.1'));
  assert.ok(await registered(0));

  assert.deepEqual(errors, []);
  console.log('Auto apply test passed: layout applied on load and survived page changes.');
} finally {
  await browser.close();
  server.close();
  rmSync(directory, { recursive: true, force: true });
}
