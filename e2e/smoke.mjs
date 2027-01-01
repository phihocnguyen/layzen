// Loads the built extension into a throwaway Chrome profile and drives it from its toolbar icon.
// Requires `npm run build` and, once, `npm run test:e2e:setup`. That downloads Chrome for Testing,
// which ignores policies set for the installed Chrome. CHROME_PATH selects another binary.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { getInstalledBrowsers } from '@puppeteer/browsers';
import puppeteer from 'puppeteer-core';

import { closeWelcome } from './harness.mjs';
import { checkStyleEngine, STRICT_PAGE } from './styleEngine.mjs';

const [downloaded] = await getInstalledBrowsers({ cacheDir: resolve('.chrome') });
const executablePath = process.env.CHROME_PATH ?? downloaded?.executablePath;
assert.ok(executablePath, 'No test browser found. Run: npm run test:e2e:setup');

// A page whose styles try to shrink, hide and cover the editor.
const HOSTILE_PAGE = `<!doctype html><title>Test page</title>
<style>
  html { font-size: 5px; }
  layzen-root { display: none !important; }
  button { font-size: 40px !important; }
  #cover { position: fixed; inset: 0; z-index: 2147483647; background: white; }
</style>
<a id="link" href="/elsewhere">A link</a>
<button id="buy" onclick="window.bought = true">Buy</button>
<ul class="css-9x8y7z"><li>One</li><li id=":r1:">Two <em class="price">5</em></li></ul>
<ul><li><em class="price">7</em></li></ul>
<p id="1.odd:name" aria-label='Say "hi"'>Odd names</p>
<div style="height: 2000px"></div>
<div id="cover">Covering everything</div>`;

const server = createServer((request, response) => {
  if (request.url === '/strict.css') {
    response.setHeader('content-type', 'text/css');
    response.end(STRICT_PAGE.css);
    return;
  }
  response.setHeader('content-type', 'text/html');
  if (request.url === '/strict') {
    response.setHeader('content-security-policy', STRICT_PAGE.policy);
    response.end(STRICT_PAGE.html);
    return;
  }
  response.end(HOSTILE_PAGE);
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));

const browser = await puppeteer.launch({
  executablePath,
  headless: true,
  pipe: true,
  enableExtensions: true,
});

const errors = [];
function watchErrors(page) {
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error' && !message.text().includes('favicon')) {
      errors.push(`${message.text()} ${message.location().url ?? ''}`);
    }
  });
}

try {
  const extension = await browser.installExtension(resolve('dist'));
  await closeWelcome(browser);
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

  /** Clicks the toolbar icon on a tab and returns the popup once it has settled. */
  async function openPopup(tab) {
    await tab.bringToFront();
    await extension.triggerAction(tab);
    const target = await browser.waitForTarget((candidate) => candidate.url().endsWith('/popup.html'));
    const popup = await target.asPage();
    await popup.waitForFunction(() => {
      const status = document.querySelector('[role=status]')?.textContent;
      if (!status || status.startsWith('Connecting')) return false;
      // The automatic layouts button appears a moment after the connection.
      return (
        !status.startsWith('Connected') ||
        document.body.textContent.includes('automatically')
      );
    });
    const state = await popup.evaluate(() => ({
      status: document.querySelector('[role=status]').textContent,
      buttons: [...document.querySelectorAll('button')].map((button) => button.textContent),
      width: getComputedStyle(document.querySelector('main')).width,
    }));
    return { popup, state };
  }

  /** Clicks a popup button, if named, and waits for the popup to be gone. */
  async function leavePopup(popup, button) {
    const closed = new Promise((done) => popup.once('close', done));
    if (button) await (await popup.waitForSelector(`aria/${button}`)).click();
    else await popup.close();
    await closed;
  }

  const page = await browser.newPage();
  watchErrors(page);
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  const editorOpen = () => page.$eval('html', (html) => !!html.querySelector('layzen-root'));

  let { popup, state } = await openPopup(page);
  assert.deepEqual(state, {
    status: 'Connected to 127.0.0.1.',
    buttons: ['Start editing', 'Cinema Mode', 'Choose video manually', 'Apply automatically on this site', 'Remove banners', 'Remove a banner', 'Open dashboard'],
    width: '320px',
  });
  await leavePopup(popup, 'Start editing');

  // ARIA queries reach into the closed shadow root.
  const close = await page.waitForSelector('aria/Close editor');
  const appearance = await close.evaluate((button) => {
    const box = button.getBoundingClientRect();
    return {
      fontSize: getComputedStyle(button).fontSize,
      onTop: document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)?.tagName,
    };
  });
  assert.deepEqual(appearance, { fontSize: '14px', onTop: 'LAYZEN-ROOT' });

  // Picking: clicks select page elements instead of activating them.
  await page.$eval('#cover', (cover) => cover.remove());
  const url = page.url();
  const toolbarStatus = async () =>
    (await page.waitForSelector('aria/[role="status"]')).evaluate((node) => node.textContent);
  await page.click('#link');
  await page.click('#buy');
  assert.equal(page.url(), url, 'Selecting a link followed it');
  assert.equal(await page.evaluate(() => window.bought), undefined, 'Selecting ran the button');
  assert.equal(await toolbarStatus(), 'Selected: button#buy');
  // Each selector must still find the same, single element after a reload.
  const picked = [];
  for (const target of ['ul li em', 'ul + ul em', '[aria-label]', '#buy']) {
    await page.click(target);
    const selector = await (await page.waitForSelector('aria/[role="status"]')).evaluate(
      (node) => node.title,
    );
    picked.push({ target, selector });
  }
  await page.reload();
  await page.$eval('#cover', (cover) => cover.remove());
  for (const { target, selector } of picked) {
    const same = await page.evaluate(
      (chosen, original) => {
        const matches = document.querySelectorAll(chosen);
        return matches.length === 1 && matches[0] === document.querySelector(original);
      },
      selector,
      target,
    );
    assert.ok(same, `"${selector}" does not identify "${target}"`);
  }
  // The reload closed the editor, so start it again.
  ({ popup } = await openPopup(page));
  await leavePopup(popup, 'Start editing');
  await page.waitForSelector('aria/Close editor');
  await page.click('#buy');

  await page.keyboard.press('Escape');
  assert.equal(await toolbarStatus(), 'Click an element to select it');
  assert.ok(await editorOpen(), 'The first Escape closed the editor');

  // Reopening the popup must find the editor still running.
  ({ popup, state } = await openPopup(page));
  assert.deepEqual(state.buttons, [
    'Stop editing',
    'Cinema Mode',
    'Choose video manually',
    'Apply automatically on this site',
    'Remove banners',
    'Remove a banner',
    'Open dashboard',
  ]);
  assert.ok(await editorOpen(), 'Opening the popup closed the editor');
  await leavePopup(popup, 'Stop editing');
  await page.waitForFunction(() => !document.querySelector('layzen-root'));

  for (const closeEditor of [
    async () => (await page.waitForSelector('aria/Close editor')).click(),
    () => page.keyboard.press('Escape'),
  ]) {
    ({ popup } = await openPopup(page));
    await leavePopup(popup, 'Start editing');
    await page.waitForSelector('aria/Close editor');
    await closeEditor();
    await page.waitForFunction(() => !document.querySelector('layzen-root'));
  }

  // The panel changes the selected element, and typing in it stays out of the page.
  await page.evaluate(() => {
    window.keys = 0;
    window.addEventListener('keydown', () => (window.keys += 1));
  });
  ({ popup } = await openPopup(page));
  await leavePopup(popup, 'Start editing');
  await page.waitForSelector('aria/Close editor');
  await page.click('#buy');
  const control = (name) => page.waitForSelector(`aria/${name}`);
  const press = async (name) => (await control(name)).click();
  const fill = async (name, value) => {
    await (await control(name)).click({ count: 3 });
    await page.keyboard.type(value);
  };
  const setColor = async (name, value) =>
    (await control(name)).evaluate((input, color) => {
      // Goes through the native setter so React notices the change.
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, color);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }, value);
  const buy = () =>
    page.$eval('#buy', (button) => {
      const style = getComputedStyle(button);
      const { display, width, height, translate, color, backgroundColor, fontSize } = style;
      return { display, width, height, translate, color, backgroundColor, fontSize };
    });
  const before = await buy();

  await press('Hide');
  assert.equal((await buy()).display, 'none');
  await press('Show');
  assert.equal((await buy()).display, before.display);
  await fill('Width', '200');
  await fill('Height', '60');
  await press('Apply size');
  await press('Move right');
  await press('Move down');
  await setColor('Text color', '#ff0000');
  await setColor('Background color', '#00ff00');
  await fill('Font size', '24');
  await page.keyboard.press('Enter');
  const changed = {
    display: before.display,
    width: '200px',
    height: '60px',
    translate: '10px 10px',
    color: 'rgb(255, 0, 0)',
    backgroundColor: 'rgb(0, 255, 0)',
    fontSize: '24px',
  };
  assert.deepEqual(await buy(), changed);
  assert.equal(await page.evaluate(() => window.keys), 0, 'Typing reached the page');

  // Changes outlast the editor, and a later session adds to them.
  await press('Close editor');
  await page.waitForFunction(() => !document.querySelector('layzen-root'));
  assert.deepEqual(await buy(), changed);
  ({ popup } = await openPopup(page));
  await leavePopup(popup, 'Start editing');
  await page.waitForSelector('aria/Close editor');
  await page.click('#buy');
  await press('Move right');
  assert.deepEqual(await buy(), { ...changed, translate: '20px 10px' });

  const shortcut = async (...keys) => {
    for (const key of keys) await page.keyboard.down(key);
    for (const key of keys.reverse()) await page.keyboard.up(key);
  };
  await press('Undo');
  assert.deepEqual(await buy(), changed);
  await press('Redo');
  assert.equal((await buy()).translate, '20px 10px');
  await shortcut('Control', 'z');
  assert.deepEqual(await buy(), changed);
  await shortcut('Control', 'Shift', 'Z');
  assert.equal((await buy()).translate, '20px 10px');
  await press('Reset all');
  assert.deepEqual(await buy(), before);
  await press('Undo');
  assert.equal((await buy()).translate, '20px 10px');
  await press('Reset element');
  assert.deepEqual(await buy(), before);
  await shortcut('Control', 'z');
  assert.equal((await buy()).translate, '20px 10px');
  // Inside a field, Ctrl+Z belongs to the field.
  await (await control('Width')).click();
  await shortcut('Control', 'z');
  assert.equal((await buy()).translate, '20px 10px', 'Ctrl+Z in a field undid a page change');

  await press('Close editor');

  // The layout is saved for the site and comes back when Layzen is opened again.
  const reloadAndReconnect = async () => {
    await page.reload();
    await page.$eval('#cover', (cover) => cover.remove());
    assert.deepEqual(await buy(), before);
    ({ popup } = await openPopup(page));
    const profiles = await popup.evaluate(async () =>
      Object.keys(await chrome.storage.local.get(null)).filter((key) => key.startsWith('profile:')),
    );
    return profiles;
  };
  assert.deepEqual(await reloadAndReconnect(), ['profile:127.0.0.1']);
  assert.deepEqual(await buy(), { ...changed, translate: '20px 10px' });

  // The same server under another name is another site.
  await leavePopup(popup);
  const otherSite = url.replace('127.0.0.1', 'localhost');
  await page.goto(otherSite);
  await page.$eval('#cover', (cover) => cover.remove());
  ({ popup } = await openPopup(page));
  assert.deepEqual(await buy(), before);
  await leavePopup(popup);
  await page.goto(url);

  // Reset all removes the saved copy too.
  ({ popup } = await openPopup(page));
  await leavePopup(popup, 'Start editing');
  await press('Reset all');
  await press('Close editor');
  assert.deepEqual(await reloadAndReconnect(), []);
  assert.deepEqual(await buy(), before);
  await leavePopup(popup);

  // With the editor closed, the page behaves normally again.
  await page.click('#buy');
  assert.equal(await page.evaluate(() => window.bought), true);

  // The editor and style engine must work under a strict content security policy.
  await page.goto(new URL('/strict', url).href);
  ({ popup } = await openPopup(page));
  await leavePopup(popup, 'Start editing');
  const strictClose = await page.waitForSelector('aria/Close editor');
  assert.equal(
    await strictClose.evaluate((button) => getComputedStyle(button).fontSize),
    '14px',
    'The page policy blocked the editor styles',
  );
  await strictClose.click();
  await checkStyleEngine(page);

  await page.goto('chrome://version');
  ({ popup, state } = await openPopup(page));
  assert.equal(state.status, "Layzen can't run on this page.");
  assert.deepEqual(state.buttons, ['Open dashboard']);
  await leavePopup(popup, 'Open dashboard');

  const dashboard = await (
    await browser.waitForTarget((target) => target.url().includes('/options.html'))
  ).page();
  watchErrors(dashboard);
  const heading = () => dashboard.$eval('h2', (node) => node.textContent);
  await dashboard.waitForSelector('h2');
  assert.equal(await heading(), 'Sites');
  await dashboard.click('a[href="#about"]');
  await dashboard.waitForFunction(() => document.querySelector('h2')?.textContent === 'About');
  await dashboard.reload();
  await dashboard.waitForSelector('h2');
  assert.equal(await heading(), 'About');

  assert.deepEqual(errors, []);
  console.log('Smoke test passed: connect, edit mode, restricted page and dashboard.');
} finally {
  await browser.close();
  server.close();
}
