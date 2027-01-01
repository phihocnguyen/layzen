// Runs the axe checks on Layzen's own pages.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { start } from './harness.mjs';

const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const SECTIONS = ['sites', 'protection', 'welcome', 'about'];

const test = await start({ '/': '<!doctype html><title>Page</title><video></video>' });
try {
  const page = await test.newPage(`chrome-extension://${test.id}/options.html`);
  await page.evaluate(() =>
    chrome.storage.local.set({
      'profile:a.test': {
        hostname: 'a.test',
        enabled: true,
        rules: [{ selector: 'p', declarations: { display: 'none' } }],
        updatedAt: 1,
      },
      'protect:a.test': { enabled: true, allowed: ['pay.test'] },
    }),
  );

  const problems = [];
  async function check(target, name) {
    await target.evaluate(axe);
    const { violations } = await target.evaluate(() => window.axe.run(document));
    for (const { id, nodes } of violations) {
      problems.push(`${name}: ${id} at ${nodes.map((node) => node.target.join(' ')).join(', ')}`);
    }
  }

  for (const section of SECTIONS) {
    await page.goto(`chrome-extension://${test.id}/options.html#${section}`);
    await page.waitForSelector('h2');
    await new Promise((done) => setTimeout(done, 300));
    await check(page, section);
  }

  // The popup, connected to a page so that every control is there.
  await page.close();
  // The harness keeps popup.html open in a tab, which would be mistaken for the popup.
  await test.extension.close();
  const site = await test.newPage(`${test.url}/`);
  await site.bringToFront();
  await (await test.browser.extensions()).get(test.id).triggerAction(site);
  const popup = await (
    await test.browser.waitForTarget((target) => target.url().endsWith('/popup.html'))
  ).asPage();
  await popup.waitForFunction(() => document.body.textContent.includes('Remove a banner'), {
    polling: 100,
  });
  await new Promise((done) => setTimeout(done, 300));
  await check(popup, 'popup');

  assert.deepEqual(problems, []);
  console.log('Accessibility test passed: no axe violations in the dashboard or popup.');
} finally {
  await test.close();
}
