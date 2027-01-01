// Protection against click traps in a real browser.
import assert from 'node:assert/strict';
import { start, until } from './harness.mjs';

const test = await start({
  '/pop': `<!doctype html><title>Pop</title><div id="log"></div>
    <button id="popup">popup</button><button id="redirect">redirect</button>
    <a id="link" href="/next">next page</a>
    <script>
      const other = 'http://localhost:' + location.port + '/next';
      popup.onclick = () => { log.textContent = String(window.open(other)); };
      redirect.onclick = () => { setTimeout(() => { location.href = other; }, 50); };
    </script>`,
  '/next': '<!doctype html><title>Next</title>',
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
  // Registration happens in the background, shortly after the setting is saved.
  const registered = () =>
    test.worker.evaluate(async () => {
      while ((await chrome.scripting.getRegisteredContentScripts()).length < 2) {
        await new Promise((done) => setTimeout(done, 100));
      }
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
  // Pop-ups and redirects to other sites are stopped; the site's own links work.
  await protect(true);
  await registered();
  await page.goto(`${test.url}/pop`);
  await until(page, () => window.layzenGuard === true);
  const tabs = async () => (await test.browser.pages()).length;
  const open = await tabs();
  await page.click('#popup');
  await until(page, () => document.getElementById('log').textContent === 'null');
  await until(page, () => document.querySelector('layzen-notice'));
  await page.click('#redirect');
  await new Promise((done) => setTimeout(done, 700));
  assert.equal(page.url(), `${test.url}/pop`);
  assert.equal(await tabs(), open);
  await Promise.all([page.waitForNavigation(), page.click('#link')]);
  assert.equal(page.url(), `${test.url}/next`);

  // Registered for pages loaded later, and stands aside once turned off.
  await page.goto(`${test.url}/pop`);
  await until(page, () => window.layzenGuard === true);
  await protect(false);
  await until(page, () => document.documentElement.getAttribute('data-layzen-guard') === 'off');
  await page.click('#popup');
  await until(page, () => document.getElementById('log').textContent !== '');
  assert.equal(await page.$eval('#log', (node) => node.textContent), '[object Window]');

  // The notice can allow a destination, which the user can then open.
  await page.bringToFront();
  await protect(true);
  await registered();
  await page.reload();
  await until(page, () => window.layzenGuard === true);
  await until(page, () => document.documentElement.getAttribute('data-layzen-guard') !== 'off');
  await page.click('#popup');
  await (await page.waitForSelector('layzen-notice >>> button', { visible: true })).click();
  await until(page, () => document.documentElement.getAttribute('data-layzen-allow') === 'localhost');
  await page.bringToFront();
  await page.click('#popup');
  assert.equal(await page.$eval('#log', (node) => node.textContent), '[object Window]');

  console.log('Protect test passed: click trap blocked and restored.');
} finally {
  await test.close();
}
