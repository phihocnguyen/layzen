// Advert blocking with the shipped rules in a real browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { start, until } from './harness.mjs';

const pages = {
  '/': `<!doctype html><title>Ads</title>
    <div class="adsbygoogle-wrapper" style="height:90px">advert</div><p id="text">article</p>
    <iframe src="/frame" title="frame"></iframe>
    <div id="floating" class="any-name" style="position:fixed;left:0;bottom:0">
      <a href="https://bet.example/"><img alt="" width="300" height="60"
        src="data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw=="></a>
    </div>`,
  '/frame': '<!doctype html><div class="adsbygoogle-wrapper">advert</div>',
  '/ad-server.js': '',
  '/app.js': '',
};
const test = await start(pages, ['*://*/*']);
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

  const shown = (count) =>
    until(
      page,
      (expected) => {
        const documents = [document, document.querySelector('iframe').contentDocument];
        const visible = documents.filter((item) => {
          const advert = item?.querySelector('.adsbygoogle-wrapper');
          return advert && item.defaultView.getComputedStyle(advert).display !== 'none';
        });
        return visible.length === expected;
      },
      count,
    );

  await enabled(0);
  assert.equal(await loads('/ad-server.js'), true);
  await shown(2);
  // The page is already open when the switch goes on.
  // Each switch in the real popup moves, and reloads the page behind it.
  await test.extension.close();
  const flip = async (name) => {
    await page.bringToFront();
    await (await test.browser.extensions()).get(test.id).triggerAction(page);
    const opened = await (
      await test.browser.waitForTarget((target) => target.url().endsWith('/popup.html'))
    ).asPage();
    const reloaded = page.waitForNavigation();
    const control = await opened.waitForSelector(`aria/${name}`);
    const before = await control.evaluate((input) => input.checked);
    await control.click();
    await reloaded;
    await until(opened, (input, was) => input.checked !== was, control, before);
    await opened.close();
    await page.bringToFront();
  };
  const floating = (display) =>
    until(
      page,
      (wanted) => getComputedStyle(document.getElementById('floating')).display === wanted,
      display,
    );
  await flip('Remove banners');
  await shown(0);
  await floating('none');
  // A banner that arrives later is hidden too.
  assert.equal(
    await page.evaluate(() => {
      const late = document.createElement('div');
      late.className = 'adsbygoogle-wrapper';
      document.body.append(late);
      const { display } = getComputedStyle(late);
      late.remove();
      return display;
    }),
    'none',
  );
  assert.equal(await page.$eval('#text', (node) => getComputedStyle(node).display), 'block');
  await page.reload();
  await shown(0);
  await enabled(2);
  assert.equal(await loads('/ad-server.js'), false);
  assert.equal(await loads('/app.js'), true);

  // Off for this site only: removal itself stays on.
  await flip('On this site');
  await shown(2);
  await floating('block');
  assert.equal(await loads('/ad-server.js'), true);
  await enabled(2);
  await flip('On this site');
  await shown(0);
  assert.equal(await loads('/ad-server.js'), false);
  await test.worker.evaluate(() => chrome.storage.local.set({ adblock: { enabled: false } }));
  await enabled(0);
  await shown(2);
  assert.equal(await loads('/ad-server.js'), true);
  console.log('Advert blocking works.');
} finally {
  await test.close();
}
