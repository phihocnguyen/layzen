// Advert blocking with the shipped rules in a real browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { start, until } from './harness.mjs';

const test = await start({
  '/': '<!doctype html><title>Ads</title>',
  '/ad-server.js': '',
  '/app.js': '',
});
try {
  // Chrome silently skips a bad rule in a ruleset, but refuses it as a session rule.
  for (const name of ['easylist', 'abpvn']) {
    const rules = JSON.parse(readFileSync(`dist/rules/${name}.json`, 'utf8'));
    await test.worker.evaluate(async (all) => {
      for (let from = 0; from < all.length; from += 4000) {
        const batch = all.slice(from, from + 4000);
        await chrome.declarativeNetRequest.updateSessionRules({ addRules: batch });
        await chrome.declarativeNetRequest.updateSessionRules({
          removeRuleIds: batch.map((rule) => rule.id),
        });
      }
    }, rules);
  }

  const page = await test.newPage(`${test.url}/`);
  const loads = (path) =>
    page.evaluate(
      (address) =>
        fetch(address, { cache: 'no-store' }).then(
          () => true,
          () => false,
        ),
      path,
    );
  const enabled = (count) =>
    test.worker.evaluate(async (expected) => {
      while ((await chrome.declarativeNetRequest.getEnabledRulesets()).length !== expected) {
        await new Promise((done) => setTimeout(done, 100));
      }
    }, count);
  const toggle = (value) =>
    test.extension.evaluate((on) => chrome.storage.local.set({ adblock: { enabled: on } }), value);

  await enabled(0);
  assert.equal(await loads('/ad-server.js'), true);
  await toggle(true);
  await enabled(2);
  assert.equal(await loads('/ad-server.js'), false);
  assert.equal(await loads('/app.js'), true);
  await toggle(false);
  await enabled(0);
  assert.equal(await loads('/ad-server.js'), true);
  await until(page, () => document.title === 'Ads');
  console.log('Advert blocking works.');
} finally {
  await test.close();
}
