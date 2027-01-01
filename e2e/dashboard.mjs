// The dashboard lists saved sites, and changes made there reach open pages.
import assert from 'node:assert/strict';
import { start, until } from './harness.mjs';

const chromeStorage = (hostname) => ({
  [`profile:${hostname}`]: {
    hostname,
    enabled: true,
    rules: [{ selector: '#ad', declarations: { display: 'none' } }],
    updatedAt: 1,
  },
});

const test = await start({ '/': '<!doctype html><title>Site</title><div id="ad">Advert</div>' });
try {
  await test.worker.evaluate((items) => chrome.storage.local.set(items), chromeStorage('127.0.0.1'));
  const page = await test.newPage(`${test.url}/`);
  await test.send(page, 'content/ping');
  const display = (value) =>
    until(page, (v) => getComputedStyle(document.getElementById('ad')).display === v, value);
  await display('none');

  const dashboard = await test.newPage(`chrome-extension://${test.id}/options.html#sites`);
  const toggle = await dashboard.waitForSelector('aria/Enabled');
  await toggle.click();
  await display('block');
  await toggle.click();
  await display('none');

  dashboard.on('dialog', (dialog) => void dialog.accept());
  await (await dashboard.waitForSelector('aria/Delete 127.0.0.1')).click();
  await display('block');
  await until(dashboard, () => document.body.textContent.includes('No saved sites yet'));
  assert.deepEqual(
    await dashboard.evaluate(async () => Object.keys(await chrome.storage.local.get(null))),
    ['schemaVersion'],
  );
  console.log('Dashboard test passed: sites listed, disabled, enabled and deleted.');
} finally {
  await test.close();
}
