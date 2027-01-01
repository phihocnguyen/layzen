// Loads the built extension into a throwaway Chrome profile and checks it starts.
// Requires `npm run build` and, once, `npm run test:e2e:setup`. That downloads Chrome for Testing,
// which ignores policies set for the installed Chrome. CHROME_PATH selects another binary.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { getInstalledBrowsers } from '@puppeteer/browsers';
import puppeteer from 'puppeteer-core';

const [downloaded] = await getInstalledBrowsers({ cacheDir: resolve('.chrome') });
const executablePath = process.env.CHROME_PATH ?? downloaded?.executablePath;
assert.ok(executablePath, 'No test browser found. Run: npm run test:e2e:setup');

const browser = await puppeteer.launch({
  executablePath,
  headless: true,
  pipe: true,
  enableExtensions: true,
});

try {
  const { id } = await browser.installExtension(resolve('dist'));
  const worker = await browser.waitForTarget(
    (target) => target.type() === 'service_worker' && target.url().includes(id),
  );
  assert.equal(worker.url(), `chrome-extension://${id}/background.js`);

  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await page.goto(`chrome-extension://${id}/popup.html`);
  await page.waitForSelector('h1');
  assert.equal(await page.$eval('h1', (node) => node.textContent), 'Layzen');
  const width = await page.$eval('main', (node) => getComputedStyle(node).width);
  assert.equal(width, '320px', 'Tailwind styles are not applied');
  assert.deepEqual(errors, []);

  console.log('Smoke test passed: extension installed, worker started, popup rendered.');
} finally {
  await browser.close();
}
