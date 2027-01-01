// Dark mode in a real browser, checked against the pixels that are drawn.
import assert from 'node:assert/strict';
import { start, until } from './harness.mjs';

const red = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="rgb(200,30,30)"/></svg>',
)}`;
const box = (left, style, html = '') =>
  `<div style="position:absolute;left:${left}px;top:0;width:100px;height:100px;${style}">${html}</div>`;
const content = `<style>.card{background:#fff;color:#000;transition:background-color 1s}</style>
  ${box(0, '', `<img src='${red}'>`)}
  ${box(100, '', '<video style="display:block;width:100px;height:100px;background:rgb(200,30,30)"></video>')}
  ${box(200, 'background:#000', '<span id="on-black" style="color:#777">x</span>')}
  ${box(300, 'background:#f8f8f8', '<a href="#" id="link">link</a>')}
  ${box(400, 'background:#ffcc00', '<span id="on-yellow">x</span>')}
  ${box(500, 'background:oklch(1 0 0)')}
  <iframe src="/chat" style="position:absolute;left:0;top:150px;width:200px;height:100px;border:0"></iframe>
  <div id="card" class="card" style="position:absolute;left:600px;top:0;width:100px;height:100px">text</div>`;
const test = await start({
  '/slow': '<!doctype html><title>Slow</title><script src="/wait.js"></script><body style="margin:0;background:#fff">text',
  '/wait.js': (response) => {
    setTimeout(() => {
      response.setHeader('content-type', 'text/javascript');
      response.end('');
    }, 2000);
  },
  '/theme': `<!doctype html><title>Theme</title><link id="sheet" rel="stylesheet" href="/light.css">
    <style>html[data-theme="night"] #panel { background: #000 }</style><body><div id="panel">text</div>
    <video style="display:block;width:400px;height:225px;background:rgb(200,30,30)"></video>`,
  '/light.css': (response) => {
    response.setHeader('content-type', 'text/css');
    response.end('#panel { background: #fff; width: 100px; height: 100px }');
  },
  '/black.css': (response) => {
    response.setHeader('content-type', 'text/css');
    response.end('#panel { background: #000; width: 100px; height: 100px }');
  },
  '/chat': '<!doctype html><body style="margin:0;background:#fff"><p style="color:#000">chat</p>',
  '/plain': `<!doctype html><title>Plain</title><body>${content}`,
  '/dark': `<!doctype html><title>Dark</title><body style="margin:0;background:#111;color:#eee">text`,
});
try {
  const page = await test.newPage(`${test.url}/plain`);
  /** The colors drawn at points of the window, read back from a screenshot. */
  const pixels = async (points) => {
    await page.bringToFront();
    const shot = await page.screenshot({ encoding: 'base64' });
    return page.evaluate(
      async (data, list) => {
        const image = new Image();
        image.src = `data:image/png;base64,${data}`;
        await image.decode();
        const context = new OffscreenCanvas(image.width, image.height).getContext('2d');
        context.drawImage(image, 0, 0);
        return list.map(([x, y]) => [...context.getImageData(x, y, 1, 1).data.slice(0, 3)].join());
      },
      shot,
      points,
    );
  };
  const color = (selector) => page.$eval(selector, (node) => getComputedStyle(node).color);
  const points = [[600, 500], [50, 50], [150, 50], [250, 90], [350, 90], [450, 90], [550, 90], [650, 90], [150, 220]];
  const set = (enabled) =>
    test.extension.evaluate(
      (value) => chrome.storage.local.set({ 'dark:127.0.0.1': { enabled: value } }),
      enabled,
    );
  const toned = () => until(page, () => document.querySelector('[data-layzen-tone]'));

  await test.send(page, 'content/ping');
  const before = await pixels(points);

  await set(true);
  await toned();
  assert.deepEqual(await pixels(points), [
    '20,20,20', // white canvas
    '200,30,30', // picture, unchanged
    '200,30,30', // video, unchanged
    '0,0,0', // black, unchanged
    '26,27,25', // light gray box
    '255,204,0', // strong color, unchanged
    '20,20,20', // oklch white
    '20,20,20', // card with a transition
    '20,20,20', // frame from the same site
  ]);
  assert.equal(await color('#on-black'), 'rgb(119, 119, 119)');
  assert.equal(await color('#on-yellow'), 'rgb(0, 0, 0)');
  assert.equal(await color('#card'), 'rgb(228, 228, 226)');

  const inFrame = () =>
    page.$eval('iframe', (frame) => getComputedStyle(frame.contentDocument.querySelector('p')).color);
  assert.equal(await inFrame(), 'rgb(228, 228, 226)');
  // A message arriving in the frame is colored too.
  await page.$eval('iframe', (frame) => {
    const message = frame.contentDocument.createElement('div');
    message.style.background = '#fff';
    frame.contentDocument.body.append(message);
  });
  await until(page, () =>
    document.querySelector('iframe').contentDocument.querySelector('div[data-layzen-tone]'),
  );

  // Content added later, and a theme change made by the page itself.
  await page.evaluate(() => {
    const late = document.createElement('div');
    late.id = 'late';
    late.className = 'card';
    document.body.append(late);
    document.getElementById('card').style.backgroundColor = '#000';
  });
  await until(page, () => getComputedStyle(document.getElementById('late')).backgroundColor === 'rgb(20, 20, 20)');
  await until(page, () => getComputedStyle(document.getElementById('card')).backgroundColor === 'rgb(0, 0, 0)');
  await page.evaluate(() => {
    document.getElementById('late').remove();
    document.getElementById('card').style.backgroundColor = '';
  });
  await until(page, () => getComputedStyle(document.getElementById('card')).backgroundColor === 'rgb(20, 20, 20)');

  await set(false);
  await until(page, () => !document.querySelector('[data-layzen-tone], style[data-layzen-dark]'));
  await new Promise((done) => setTimeout(done, 1200));
  assert.deepEqual(await pixels(points), before);

  // Applied again on later pages without being asked.
  await set(true);
  await test.worker.evaluate(async () => {
    while ((await chrome.scripting.getRegisteredContentScripts()).length < 1) {
      await new Promise((done) => setTimeout(done, 100));
    }
  });
  await page.reload();
  await toned();

  // Dark while the page is still loading, before it has a body.
  const loading = page.goto(`${test.url}/slow`);
  await until(page, () => document.title === 'Slow');
  await until(page, () => getComputedStyle(document.documentElement).backgroundColor === 'rgb(20, 20, 20)');
  assert.equal(await page.evaluate(() => document.body), null);
  await loading;
  await toned();

  // The page's own theme switch, then a replaced stylesheet.
  await page.goto(`${test.url}/theme`);
  const panel = (expected) =>
    until(page, (value) => getComputedStyle(document.getElementById('panel')).backgroundColor === value, expected);
  await panel('rgb(20, 20, 20)');
  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'night'));
  await panel('rgb(0, 0, 0)');
  await page.evaluate(() => document.documentElement.removeAttribute('data-theme'));
  await panel('rgb(20, 20, 20)');
  await page.evaluate(() => (document.getElementById('sheet').href = '/black.css'));
  await panel('rgb(0, 0, 0)');

  // Layzen's own interface and the video keep their colors.
  await test.send(page, 'editor/set', { active: true });
  await until(page, () => document.querySelector('layzen-root'));
  assert.equal(await page.$eval('layzen-root', (node) => node.hasAttribute('data-layzen-tone')), false);
  await test.send(page, 'editor/set', { active: false });
  await test.send(page, 'cinema/set', { active: true });
  await until(page, () => document.querySelector('layzen-cinema-controls'));
  assert.equal(await page.$eval('video', (node) => node.hasAttribute('data-layzen-tone')), false);
  await test.send(page, 'cinema/set', { active: false });

  await page.goto(`${test.url}/dark`);
  await until(page, () => document.querySelector('style[data-layzen-dark]'));
  assert.deepEqual(await pixels([[600, 500]]), ['17,17,17']);
  assert.equal(await color('body'), 'rgb(238, 238, 238)');

  console.log('Dark mode test passed: light areas darkened; dark areas, pictures and video kept.');
} finally {
  await test.close();
}
