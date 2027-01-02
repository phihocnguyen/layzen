// A YouTube video's own subtitles, from turning captions on to the lines following
// the video. youtube.com is stood in for, so this needs no network and no model.
//   node e2e/subtitles.mjs [screenshot.png] [--translate]
// With --translate the video has English only, and the real model is downloaded.
import assert from 'node:assert/strict';
import { start } from './harness.mjs';

const [screenshot] = process.argv.slice(2).filter((arg) => !arg.startsWith('--'));
const translate = process.argv.includes('--translate');
const xml = (lines) => lines.map(([at, text]) => `<p t="${at * 1000}" d="2000">${text}</p>`).join('');
const english = xml([[0, 'Good morning.'], [2, 'See you soon.']]);
const vietnamese = xml([[0, 'Chào buổi sáng.'], [2, 'Hẹn gặp lại.']]);
const tracks = (translate ? ['en'] : ['en', 'vi']).map((languageCode) => ({
  languageCode,
  baseUrl: `https://www.youtube.com/api/timedtext?lang=${languageCode}`,
}));
const page_ = `<!doctype html><title>Video</title><body style="margin:0;background:#222">
  <div id="movie_player" style="width:800px;height:450px"><video muted style="width:800px;height:450px"></video></div>
  <script>
    const canvas = Object.assign(document.createElement('canvas'), { width: 800, height: 450 });
    setInterval(() => canvas.getContext('2d').fillRect(0, 0, 800, 450), 100);
    const video = document.querySelector('video');
    video.srcObject = canvas.captureStream();
    video.play();
    // A stream has no timeline of its own to set, so the test keeps one.
    let time = 0.5;
    Object.defineProperty(video, 'currentTime', { get: () => time, set: (value) => (time = value) });
  </script>`;

const test = await start({}, ['*://*.youtube.com/*']);
try {
  const page = await test.browser.newPage();
  await page.setRequestInterception(true);
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.protocol !== 'https:') return request.continue();
    const reply = (contentType, body) => request.respond({ contentType: `${contentType}; charset=utf-8`, body });
    if (url.pathname === '/youtubei/v1/player') {
      return reply('application/json', JSON.stringify({ captions: { playerCaptionsTracklistRenderer: { captionTracks: tracks } } }));
    }
    if (url.pathname === '/api/timedtext') {
      return reply('text/xml', url.searchParams.get('lang') === 'vi' ? vietnamese : english);
    }
    return reply('text/html', page_);
  });
  await page.goto('https://www.youtube.com/watch?v=aaaaaaaaaaa');
  await page.bringToFront();
  await test.extension.evaluate(async () => {
    const [tab] = await chrome.tabs.query({ url: '*://*.youtube.com/*' });
    await chrome.runtime.sendMessage({ type: 'caption/set', payload: { tabId: tab.id, on: true } });
  });
  const caption = await test.worker.evaluate(async () => (await chrome.storage.local.get('caption')).caption);
  assert.deepEqual([caption.status, caption.source], ['listening', 'youtube'], JSON.stringify(caption));

  const shows = (...expected) =>
    page.waitForFunction(
      (wanted) => [...(document.querySelector('layzen-captions')?.shadowRoot.querySelectorAll('p') ?? [])].map((p) => p.textContent).join('|') === wanted,
      { timeout: 10000 },
      expected.join('|'),
    );
  // Polled from here: the first translation waits for the model to download.
  const translated = async (english) => {
    for (const deadline = Date.now() + 480000; Date.now() < deadline; ) {
      const lines = await page.evaluate(() => [...(document.querySelector('layzen-captions')?.shadowRoot.querySelectorAll('p') ?? [])].map((p) => p.textContent));
      if (lines[0] === english && lines[1]) return console.log(lines.join(' | '));
      await page.evaluate((time) => (document.querySelector('video').currentTime = time), english.startsWith('Good') ? 0.5 : 3);
      await new Promise((done) => setTimeout(done, 2000));
    }
    const state = await test.worker.evaluate(async () => (await chrome.storage.local.get('caption')).caption);
    assert.fail(`No translation. ${JSON.stringify(state)}`);
  };
  if (translate) await translated('Good morning.');
  else await shows('Good morning.', 'Chào buổi sáng.');
  if (screenshot) await page.screenshot({ path: screenshot });
  await page.evaluate(() => (document.querySelector('video').currentTime = 3));
  if (translate) await translated('See you soon.');
  else await shows('See you soon.', 'Hẹn gặp lại.');
  console.log('YouTube subtitles test passed.');
} finally {
  await test.close();
}
