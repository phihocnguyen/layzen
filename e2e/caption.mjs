// Live Caption for real: tab capture, model download and recognition. It needs the
// network, a recording and a window (headless Chrome captures only silence), so it is
// not part of test:e2e.
//   node e2e/caption.mjs <english-speech.wav> [screenshot.png]
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { start } from './harness.mjs';

const [recording, screenshot] = process.argv.slice(2);
assert.ok(recording, 'Give a WAV file with speech in it.');
const audio = readFileSync(recording);

process.env.HEADED = '1';
const test = await start({
  '/': `<!doctype html><title>Talk</title><body style="margin:0;background:#222">
    <video id="v" controls autoplay loop src="/speech.wav" style="width:800px;height:450px"></video>`,
  '/speech.wav': (response) => {
    response.writeHead(200, { 'content-type': 'audio/wav', 'content-length': audio.length });
    response.end(audio);
  },
});
try {
  const page = await test.newPage(`${test.url}/`);
  await test.extension.close();
  await page.bringToFront();
  await (await test.browser.extensions()).get(test.id).triggerAction(page);
  const popup = await (
    await test.browser.waitForTarget((target) => target.url().endsWith('/popup.html'))
  ).asPage();
  const started = Date.now();
  await (await popup.waitForSelector('aria/Live Caption')).click();
  // The popup may close when it loses focus, so the background is asked instead.
  // The first run downloads the models, which takes longer than one browser call may.
  for (;;) {
    const caption = await test.worker.evaluate(async () => (await chrome.storage.local.get('caption')).caption);
    if (caption?.status === 'listening') break;
    assert.notEqual(caption?.status, 'error', caption?.message);
    await new Promise((done) => setTimeout(done, 1000));
  }
  console.log(`Ready after ${Math.round((Date.now() - started) / 1000)} s`);
  await popup.close().catch(() => undefined);
  await page.bringToFront();
  await page.evaluate(() => document.getElementById('v').play());

  const lines = () =>
    page.evaluate(() =>
      [...(document.querySelector('layzen-captions')?.shadowRoot.querySelectorAll('p') ?? [])].map(
        (line) => line.textContent,
      ),
    );
  await page.waitForFunction(
    () => {
      const found = document.querySelector('layzen-captions')?.shadowRoot.querySelectorAll('p') ?? [];
      return [...found].map((line) => line.textContent).join(' ').length > 20;
    },
    { timeout: 60000, polling: 200 },
  );
  console.log('Captions:', await lines());
  await page.waitForFunction(
    () => document.querySelector('layzen-captions').shadowRoot.querySelector('.vietnamese'),
    { timeout: 120000, polling: 100 },
  );
  console.log('Both lines:', await lines());
  if (screenshot) await page.screenshot({ path: screenshot });
  const playing = await page.evaluate(() => {
    const video = document.getElementById('v');
    return !video.paused && video.currentTime > 0;
  });
  assert.ok(playing, 'The video stopped playing.');

  // Outside Cinema Mode the settings open from the video.
  await (await page.waitForSelector('aria/Subtitle settings')).click();
  await (await page.waitForSelector('aria/Largest')).click();
  await page.waitForFunction(() => {
    const host = document.querySelector('layzen-captions');
    return parseFloat(host?.style.getPropertyValue('--size') ?? '0') > 25;
  });
  if (screenshot) await page.screenshot({ path: screenshot.replace('.png', '-normal.png') });
  const textStyle = () =>
    page.evaluate(() => {
      const line = document.querySelector('layzen-captions').shadowRoot.querySelector('p');
      const computed = line && getComputedStyle(line);
      return computed && [computed.backgroundColor, computed.textShadow !== 'none'];
    });
  const waitForLine = () =>
    page.waitForFunction(
      () => document.querySelector('layzen-captions').shadowRoot.querySelector('p'),
      { timeout: 30000, polling: 50 },
    );
  await waitForLine();
  assert.deepEqual(await textStyle(), ['rgba(0, 0, 0, 0.75)', false]);
  await (await page.waitForSelector('aria/Yellow')).click();
  await page.waitForFunction(() => {
    const host = document.querySelector('layzen-captions');
    return host?.style.getPropertyValue('--color') === 'rgb(253 224 71)';
  });
  await (await page.waitForSelector('aria/Stroke')).click();
  await waitForLine();
  assert.deepEqual(await textStyle(), ['rgba(0, 0, 0, 0)', true]);
  if (screenshot) await page.screenshot({ path: screenshot.replace('.png', '-stroke.png') });
  // The other look's slider is out of sight.
  assert.equal(await page.$('aria/Background opacity[role="slider"]'), null);
  await (await page.waitForSelector('aria/Close subtitle settings')).click();

  // Cinema Mode lifts the player above the page; the captions have to stay above it.
  await test.worker.evaluate(async () => {
    const [tab] = await chrome.tabs.query({ active: true });
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] });
    await chrome.tabs.sendMessage(tab.id, { type: 'cinema/set', payload: { active: true } });
  });
  await page.waitForFunction(() => document.querySelector('[data-layzen-cinema]:popover-open'));
  await page.waitForFunction(
    () => {
      const host = document.querySelector('layzen-captions');
      return host?.matches(':popover-open') && !!host.shadowRoot.querySelector('p');
    },
    { timeout: 30000, polling: 100 },
  );
  if (screenshot) await page.screenshot({ path: screenshot.replace('.png', '-cinema.png') });

  // The bar is faded until pointed at.
  await page.mouse.move(5, 5);
  await new Promise((done) => setTimeout(done, 500));
  if (screenshot) await page.screenshot({ path: screenshot.replace('.png', '-faded.png') });
  // The subtitle settings on the bar change the captions at once.
  await (await page.waitForSelector('aria/Subtitle settings')).click();
  await (await page.waitForSelector('aria/Largest')).click();
  await page.waitForFunction(() => {
    const host = document.querySelector('layzen-captions');
    return parseFloat(host?.style.getPropertyValue('--size') ?? '0') > 25;
  });
  await page.waitForFunction(
    () => document.querySelector('layzen-captions')?.shadowRoot.querySelector('p'),
    { timeout: 30000, polling: 100 },
  );
  if (screenshot) await page.screenshot({ path: screenshot.replace('.png', '-settings.png') });
  await page.keyboard.press('Escape');
  assert.ok(await page.$('[data-layzen-cinema]'), 'Escape left Cinema Mode with the settings open.');

  // Switching off takes the captions and the hidden page away.
  await test.worker.evaluate(async () => {
    const [tab] = await chrome.tabs.query({ active: true });
    await chrome.tabs.remove(tab.id);
  });
  await test.worker.evaluate(async () => {
    while ((await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'] })).length) {
      await new Promise((done) => setTimeout(done, 100));
    }
  });
  console.log('Live Caption test passed.');
} finally {
  await test.close();
}
