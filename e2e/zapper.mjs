// Removing banners by clicking them, in a real browser.
import assert from 'node:assert/strict';
import { start, until } from './harness.mjs';

const test = await start({
  '/': `<!doctype html><title>Banners</title><style>body{margin:0}
      #box{position:relative;width:640px;height:360px} video{width:640px;height:360px;background:#333}
      #ad{position:absolute;left:40px;top:250px;width:300px;height:80px;z-index:5}
      #ad a{display:block;width:100%;height:100%;background:#fc0}
      #framed{position:absolute;left:360px;top:250px;width:250px;height:80px;border:0;z-index:5}</style>
    <div id="box"><video></video>
      <div id="ad"><a href="https://ads.example/">Buy now</a></div>
      <iframe id="framed" src="/banner"></iframe></div>`,
  '/banner': '<!doctype html><body style="margin:0;background:#0cf">Advert</body>',
});
try {
  const page = await test.newPage(`${test.url}/`);
  await test.send(page, 'zap/start');
  await page.bringToFront();
  const display = (id) => page.$eval(id, (element) => getComputedStyle(element).display);
  const gone = (id) =>
    until(page, (selector) => getComputedStyle(document.querySelector(selector)).display === 'none', id);

  await page.mouse.click(100, 290);
  await gone('#ad');
  assert.equal(page.url(), `${test.url}/`);
  await page.mouse.click(450, 290);
  await gone('#framed');
  // The video itself stays, however often it is clicked.
  await page.mouse.click(320, 100);
  assert.equal(await display('video'), 'inline');

  await (await page.waitForSelector('layzen-zapper >>> button ::-p-text(Undo)')).click();
  await until(page, () => getComputedStyle(document.querySelector('#framed')).display !== 'none');
  await page.keyboard.press('Escape');
  await until(page, () => !document.querySelector('layzen-zapper'));

  // The removal is remembered for the site.
  await page.reload();
  await test.send(page, 'content/ping');
  await gone('#ad');
  console.log('Banner test passed: banners removed by clicking, undone and remembered.');
} finally {
  await test.close();
}
